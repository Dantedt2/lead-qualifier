# Lead qualifier

An AI agent that chats with a lead who already exists in HubSpot, finds out whether they qualify for a master's program, and keeps the CRM up to date while they talk.

- **Qualified:** the answers are saved on the contact and its deal moves to the next pipeline stage.
- **Not qualified:** the answers and the reason are saved on the contact, and the deal stays where it is.

A panel next to the chat shows what HubSpot has stored after every message.

## Run it

You need Node 24, a HubSpot test account and an OpenAI API key.

1. **HubSpot service key.** In HubSpot, go to Development > Keys > Service keys and create one with these scopes:
   - `crm.objects.contacts.read`, `crm.objects.contacts.write`
   - `crm.objects.deals.read`, `crm.objects.deals.write`
   - `crm.schemas.contacts.read`, `crm.schemas.contacts.write`
   - `crm.schemas.deals.read`, `crm.schemas.deals.write`

   The challenge suggested a private app token, but HubSpot no longer allows new private apps. A service key is its replacement and is also a bearer token.
2. **Sample data.** Create a contact and a deal associated with it, in the first stage of the pipeline.
3. **Install and configure.** Copy `.env.example` to `.env` and fill in both keys.
   ```
   npm install
   npm run setup:hubspot              # shows the properties it would create
   npm run setup:hubspot -- --apply   # creates them; never changes or removes existing ones
   npm run dev
   ```
4. **Open the chat** at `http://localhost:3000/?contactId=<HubSpot contact ID>`. The ID is the last number in the contact's URL in HubSpot.

| Command | What it does |
|---|---|
| `npm test` | Rules, mapping and saving. Calls neither OpenAI nor HubSpot |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run try:agent` | Scripted chats against the real model. Costs about one cent |

## How it works

```
Browser (chat + HubSpot panel)
   |  server actions
src/app       loads the lead, runs one turn, saves the result
   |                         |
src/agent                 src/hubspot
prompt, tools, rules      contacts, deals, pipeline
   |                         |
OpenAI                    HubSpot
```

For each message from the lead:

1. The server reads the contact and its deals from HubSpot, including the conversation so far.
2. The model answers. When the lead gives an answer, it calls `save_answers` with the data.
3. **Code** validates that data, applies the rules and returns what is still missing, or the verdict. The model only puts it into words.
4. The contact is written first and the deal second, so a deal never moves without its verdict.

### Prompt and tools

The system prompt is in [`src/agent/prompt.ts`](src/agent/prompt.ts). It carries the program catalogue, what is known and what is missing. The tools are in [`src/agent/agent.ts`](src/agent/agent.ts):

| Tool | Use |
|---|---|
| `save_answers` | Program, studies, availability, payment, city. Its result is the verdict or the missing answers |
| `update_contact_details` | Corrects name, email or phone. Only offered if the lead has another open process |
| `close_duplicate` | Ends a chat for a program the lead already has open. Same condition |

The model never chooses which contact, deal or stage is written.

### Qualification rules

| Rule | Criterion |
|---|---|
| Studies | Bachiller or higher, including FP Grado Superior and equivalent foreign studies |
| Economic support | Can pay without a scholarship. Paying in instalments is fine if the program allows it |
| Availability | Weekday mornings or evenings |
| Program | One of the three offered |

An unclear answer is never treated as a "no": the lead stays "in progress". Prices, formats and instalments are sample data in [`src/agent/catalogue.ts`](src/agent/catalogue.ts), because the brief does not give any.

## Main decisions

All of them, with the reasons, the rejected options and what the AI suggested, are in [`docs/decisions.md`](docs/decisions.md).

- **Code gives the verdict, not the model.** It is testable, and a lead cannot talk the model into qualifying them.
- **Each answer is saved as it is learned.** If a lead leaves halfway, the team can see where they stopped.
- **The verdict closes the chat.** The lead can start again from scratch whenever they want, because circumstances change.
- **The agent only touches deals in the first stage.** It cannot move one twice or interfere with one the team is handling.
- **No repeated processes.** If the lead picks a program they already have open, the agent says so, asks them to confirm their contact details, and the duplicate deal is deleted. HubSpot keeps it in its recycle bin.
- **HubSpot is the only storage.** The conversation is a text property on the contact, so there is no database.
- **`gpt-6-luna` through the official SDK.** It is cheap and passes the scripted chats. Response storage is off.

## Beyond the brief

- Live HubSpot panel, and an "in progress" status.
- Conversations are saved and can be resumed.
- Several processes per lead, with a choice between continuing and starting another.
- Duplicate detection, with contact details confirmed and corrected in the chat.
- Instalments per program, with the offer to switch to one that allows them.
- Failed HubSpot writes are retried, shown in the panel and sent again later.
- The agent answers in the lead's language and stays on topic.

## Known limits

- **It runs on localhost and has no login.** Anyone with a contact ID could open that lead's chat. It needs access control, such as signed links, before being deployed.
- Restarts are unlimited, so there is no cap on model cost per lead.
- Writes that failed are kept in memory and are lost if the server restarts.
- If the model misreads an answer, the verdict is wrong too. The panel and the saved conversation make that visible.
- **Question for the client:** a master's usually requires a university degree, but the brief asks for Bachiller. The app follows the brief.

## How AI was used

The project was built with Claude Code. The developer made the product decisions, and the AI proposed options, wrote the code and tested it.

- [`CLAUDE.md`](CLAUDE.md) sets the working rules: no code that depends on an open decision, and options with trade-offs before each choice.
- [`docs/plan.md`](docs/plan.md) has the phases and the prompts that started them.
- [`docs/decisions.md`](docs/decisions.md) records who proposed what, including where the developer overruled the AI or changed their mind.

The OpenAI key provided for the challenge is only used by the app, never for coding.
