import OpenAI from "openai";
import type { FunctionTool, ResponseInput } from "openai/resources/responses/responses";
import type { ProgramId } from "./catalogue.ts";
import { DETAIL_FIELDS, parseDetails, type ContactDetails, type DetailField } from "./contact-details.ts";
import { buildPrompt } from "./prompt.ts";
import { CHOICES, dropOpenPrograms, evaluate, needsSwitch, parseAnswers, type Answers, type Evaluation } from "./qualification.ts";

const MODEL = "gpt-6-luna";
const MAX_ROUNDS = 4;

export type Message = { role: "user" | "assistant"; content: string };
export type Conversation = {
  name?: string;
  messages: Message[];
  answers: Answers;
  /** Programs the lead already has open in other deals. */
  openPrograms: ProgramId[];
  /** Only shown to the model when there are open programs. */
  details: ContactDetails;
};
/** Stores one corrected detail. Returns why it failed, or null if it was saved. */
export type SaveDetail = (field: DetailField, value: string) => Promise<string | null>;
export type Turn = {
  reply: string;
  answers: Answers;
  evaluation: Evaluation;
  /** The lead only wanted a program they already have open, so this process has to go. */
  duplicate: boolean;
  usage: { input: number; output: number };
};

const nullableChoice = (values: readonly string[]) => ({ type: ["string", "null"], enum: [...values, null] });

const saveAnswers: FunctionTool = {
  type: "function",
  name: "save_answers",
  description:
    "Saves what the lead has just answered. Use null for anything they have not said. Returns what is still missing, or the verdict.",
  strict: true,
  parameters: {
    type: "object",
    additionalProperties: false,
    required: [...Object.keys(CHOICES), "city", "keeps_program"],
    properties: {
      program: nullableChoice(CHOICES.program),
      education_level: {
        ...nullableChoice(CHOICES.education_level),
        description: "Highest level completed. higher_vocational is FP Grado Superior.",
      },
      availability: nullableChoice(CHOICES.availability),
      payment: {
        ...nullableChoice(CHOICES.payment),
        description:
          "can_pay: can pay without a scholarship. installments_only: can pay without a scholarship, but only in instalments. needs_support: cannot go ahead without a scholarship.",
      },
      city: {
        type: ["string", "null"],
        description: 'Where the lead lives, only for in-person programs. "Not shared" if they prefer not to say.',
      },
      keeps_program: {
        type: ["boolean", "null"],
        description:
          "true only if the lead was asked to switch to a program that allows instalments and clearly refused. Otherwise null.",
      },
    },
  },
};

const updateDetails: FunctionTool = {
  type: "function",
  name: "update_contact_details",
  description:
    "Corrects the lead's own contact details. Send only what the lead says is wrong, with the new value they gave, and null for the rest. Returns what was saved and what was not.",
  strict: true,
  parameters: {
    type: "object",
    additionalProperties: false,
    required: [...DETAIL_FIELDS, "rest_confirmed"],
    properties: {
      ...Object.fromEntries(DETAIL_FIELDS.map((field) => [field, { type: ["string", "null"] }])),
      rest_confirmed: {
        type: "boolean",
        description: 'true if the lead has said that everything else is right, as in "all good except my phone". This closes the chat.',
      },
    },
  },
};

const closeDuplicate: FunctionTool = {
  type: "function",
  name: "close_duplicate",
  description:
    "Closes this chat because the lead already has an open process for the program they chose. Only after they have confirmed their contact details.",
  strict: true,
  parameters: { type: "object", additionalProperties: false, required: [], properties: {} },
};

async function correctDetails(input: unknown, saveDetail: SaveDetail) {
  const { valid, invalid } = parseDetails(input);
  const saved: DetailField[] = [];
  const failed: Record<string, string> = Object.fromEntries(invalid.map((field) => [field, "not a valid value"]));
  // One by one, so that a rejected email does not lose a correct phone.
  for (const [field, value] of valid) {
    const error = await saveDetail(field, value);
    if (error) failed[field] = error;
    else saved.push(field);
  }
  return { saved, failed };
}

/** Answers one lead message. Does not modify `conversation`: the caller stores the result, except corrected details. */
export async function runTurn(
  client: OpenAI,
  conversation: Conversation,
  message: string,
  saveDetail: SaveDetail,
): Promise<Turn> {
  const { openPrograms, details } = conversation;
  let answers = dropOpenPrograms(conversation.answers, openPrograms);
  let evaluation = evaluate(answers);
  // A refusal only counts if the problem was already there before this message, so the offer was made.
  const canRefuseSwitch = needsSwitch(answers);
  if (evaluation.verdict) throw new Error("The conversation already has a verdict");

  const instructions = buildPrompt(conversation.name, answers, evaluation.missing, openPrograms, details);
  const input: ResponseInput = [...conversation.messages, { role: "user", content: message }];
  const usage = { input: 0, output: 0 };
  let duplicate = false;

  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const response = await client.responses.create({
      model: MODEL,
      instructions,
      input,
      tools: openPrograms.length > 0 ? [saveAnswers, updateDetails, closeDuplicate] : [saveAnswers],
      // A verdict or a closed duplicate is final, and the last round has to produce text.
      tool_choice: evaluation.verdict || duplicate || round === MAX_ROUNDS ? "none" : "auto",
      parallel_tool_calls: false,
      reasoning: { effort: "low" },
      max_output_tokens: 2000,
      store: false,
    });
    usage.input += response.usage?.input_tokens ?? 0;
    usage.output += response.usage?.output_tokens ?? 0;

    const calls = response.output.filter((item) => item.type === "function_call");
    if (calls.length === 0) {
      // The model sometimes sends two versions of its answer, and `output_text` would join them.
      const last = response.output.findLast((item) => item.type === "message");
      const reply = last?.content.map((part) => (part.type === "output_text" ? part.text : "")).join("");
      if (!reply) throw new Error(`OpenAI returned no text (${response.status})`);
      return { reply, answers, evaluation, duplicate, usage };
    }

    // With storage off, the model needs its own reasoning and calls sent back.
    input.push(...response.output.filter((item) => item.type === "reasoning" || item.type === "function_call"));
    for (const call of calls) {
      const args: unknown = JSON.parse(call.arguments);
      let result: unknown;
      if (call.name === updateDetails.name) {
        const correction = await correctDetails(args, saveDetail);
        const confirmed = (args as { rest_confirmed?: unknown } | null)?.rest_confirmed === true;
        // Closed here too: the model often said goodbye without calling close_duplicate.
        duplicate = confirmed && !answers.program && Object.keys(correction.failed).length === 0;
        result = { ...correction, closed: duplicate };
      } else if (call.name === closeDuplicate.name) {
        // A program here means the lead moved on to one that is not open.
        duplicate = !answers.program;
        result = { closed: duplicate };
      } else {
        answers = dropOpenPrograms({ ...answers, ...parseAnswers(args) }, openPrograms);
        const refused = (args as { keeps_program?: unknown } | null)?.keeps_program === true;
        result = evaluation = evaluate(answers, canRefuseSwitch && refused);
      }
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
  }
  throw new Error("OpenAI did not answer the lead");
}
