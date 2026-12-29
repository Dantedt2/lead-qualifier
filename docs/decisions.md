# Decisions

The developer makes these decisions. AI may propose options.
When one is closed, change OPEN to DECIDED and fill in:

> **Choice:** ... **Why:** ... **Rejected:** ... **AI suggested:** ...

## Before any code

- **D1 Repo and framework: DECIDED.** Next.js in one repo, separate frontend and backend, or a Node service with no web UI?
  > **Choice:** Next.js in one repo. **Why:** backend and frontend together, without maintaining two projects. **Rejected:** separate frontend and backend (more work than the time allows); Node service with no web UI (nothing visual to demo). **AI suggested:** the same; the developer proposed it first.
- **D2 Chat interface: DECIDED.** Web page, Telegram or CLI? If web, does it also show what was written to HubSpot?
  > **Choice:** web chat with a read-only side panel showing the contact fields, verdict and deal stage as stored in HubSpot. **Why:** the developer accepted the AI's argument that the conversation and its effect on the CRM are visible on one screen. **Rejected:** chat only (the CRM changes stay hidden); Telegram (extra identity mapping, and the changes stay hidden). **AI suggested:** the same. **Note:** the panel is for the demo and the sales team; a real lead would not see it.
- **D3 Who gives the verdict: DECIDED.** The LLM, or code applying the rules to data the LLM extracted?
  > **Choice:** code. The LLM returns JSON with the lead's data, and code compares it with the minimum requirements we define: equal or better qualifies. **Why:** the developer wants the decision made by code against criteria we define, not by the model. **Rejected:** the LLM decides (can be wrong or talked into it, hard to test); LLM proposes and code validates (more complexity, and conflicts to resolve). **AI suggested:** code decides; the "equal or better" comparison is the developer's idea. **Known limit:** if the LLM misreads an answer, the verdict is wrong too.
- **D4 When to write to HubSpot: DECIDED.** After each new fact, or once at the end?
  > **Choice:** each new fact as it is learned; the verdict and the deal move at the end. **Why:** traceability. Conversations may get long, and the developer wants to know where leads stop when they do not finish. **Rejected:** one write at the end (an abandoned conversation leaves nothing). **AI suggested:** the same, so that partial data is not lost.
- **D17 Failed writes: DECIDED.** What happens when HubSpot rejects a write or does not answer?
  > **Choice:** retry once; if it fails again, keep chatting, show the error in the panel and resend with the next message. The verdict is always written before the deal moves, and the agent never claims something was saved when it was not. **Why:** proposed by AI and approved by the developer. It avoids a moved deal with no recorded reason.
- **D18 Unfinished leads: DECIDED.** Is a third status, "in progress", added so that started but unfinished conversations can be found in HubSpot?
  > **Choice:** yes, set on the lead's first message. The fields still empty show where they stopped. **Why:** follows from the developer's reason for D4, knowing where leads stop. Proposed by AI and approved by the developer. **Note:** goes beyond the brief, which only asks for qualified / not qualified.

## Before the agent

- **D5 Bachiller: DECIDED.** Do a university degree, vocational training (FP) or foreign equivalents count?
  > **Choice:** Bachiller or anything above it: FP Grado Superior, university degree, postgraduate. FP Grado Medio alone does not count. For foreign studies the agent asks whether they give access to university, are university studies, or are postgraduate, and stores the matching level. **Why:** FP Grado Superior is above Bachiller, so it meets "equal or better" (D3); foreign studies need an equivalence to be compared. **Rejected:** counting all FP; rejecting foreign studies outright. **AI suggested:** the same FP rule; the developer extended the foreign studies question to capture the level. **Question for the client:** a master's usually requires a university degree, but the brief asks for Bachiller. We follow the brief.
- **D6 Economic support: DECIDED.** Does paying in instalments count as support? What about a lead who is unsure?
  > **Choice:** what matters is that the lead can pay without a scholarship.
  > - Instalments are not support, but each program states whether it allows them. The agent must never offer them for a program that does not.
  > - Wanting a scholarship is fine if the lead can pay without one.
  > - If it depends on the price, the agent gives the program's price and asks again. If the lead still does not know, the field stays empty and the lead stays "in progress" for a person to follow up.
  >
  > **Why:** anyone would welcome a scholarship; the point is to confirm they can pay without it, and nobody can confirm that without knowing the price. **Rejected:** treating any mention of a scholarship as a failure; disqualifying unsure leads. **AI suggested:** the three basic criteria; the instalments attribute and giving the price are the developer's additions.
- **D19 Program catalogue: DECIDED.** Price, instalments and format of each program (the brief gives none, so they are sample data). What if the lead can only pay in instalments and the program does not allow them?
  > **Choice:** a file in the repo with this sample data:
  >
  > | Master in | Price | Instalments | Format |
  > |---|---|---|---|
  > | Data Analytics | 6,000 EUR | yes | online |
  > | Digital Marketing | 4,500 EUR | yes | online |
  > | Education Management | 5,000 EUR | no | in person, Madrid |
  >
  > If the lead can only pay in instalments and the program does not allow them, the agent says so and mentions the programs that do. If the lead does not switch, they are not qualified, and the reason says why. Code enforces the order: a refusal only counts in a later message than the one that revealed the problem, because the model sometimes closed the chat too early. The agent asks where the lead lives only for in-person programs; it does not affect the verdict. **Why:** follows from the developer's instalments rule in D6. Data and handling were proposed by AI and approved by the developer. **Rejected:** a database for three programs.
- **D7 Availability and program: DECIDED.** What if the lead can do both slots, neither, or is undecided between programs?
  > **Choice:** classes are always on weekdays.
  > - Any slot works: meets the rule, stored as "both".
  > - Only weekends or nights: the agent confirms that no weekday morning or evening works, then it does not meet the rule, stored as "neither".
  > - Unsure about availability: ask once more; if still unsure, leave it empty and "in progress".
  > - Undecided between programs: help them choose and store the one they would start with.
  > - Program not offered: show the three available; if none interests them, it does not meet the rule, stored as "not offered".
  >
  > **Why:** same principle as D6: a doubtful answer does not rule anyone out, only a clear and confirmed "no" does. Criteria proposed by AI and approved by the developer; weekdays confirmed by the developer.
- **D8 Early exit: DECIDED.** When one rule fails, stop there or collect the remaining fields?
  > **Choice:** stop at the first confirmed "no", explain to the lead why they do not qualify, and say goodbye. Question order: program, studies, availability, payment, and location only for in-person programs. The order is a guide: anything the lead volunteers is stored and not asked again, and the reason lists every failed rule already known. **Why:** continuing would add LLM cost with no benefit. **Rejected:** collecting every field anyway. **AI suggested:** stopping, and the order; explaining the reasons to the lead is the developer's requirement.
- **D9 Changed answers: DECIDED.** If the lead corrects themselves after the verdict, is it re-evaluated? Can a moved deal move back?
  > **Choice:** answers can change freely during the conversation. The verdict closes it: nothing can be edited afterwards, and being evaluated again means a new conversation from scratch. The agent never moves a deal back. **Why:** circumstances change over time: someone who cannot pay today may be able to in two or three months. **Rejected:** re-evaluating after the verdict (extra cost, and leads could try answers until they qualify). **AI suggested:** closing at the verdict; starting from scratch is the developer's idea.
- **D20 Starting again: DECIDED.** Who can start a new conversation after a verdict, and when? What happens to the previous answers?
  > **Choice:** the lead, whenever they want. It starts from scratch: the previous answers are cleared from the contact, and HubSpot's property history keeps them. An "in progress" conversation is resumed instead, with nothing cleared. **Why:** we do not control the lead's finances and blocking them would be unfair: they may decide to spend the money after all, or get a loan on their own. **Rejected:** only the sales team can reopen; a waiting period. **AI suggested:** reopening by the sales team; the developer chose otherwise. **Accepted risk:** a lead can retry with different answers until they qualify, and each retry costs LLM calls.
- **D10 Language, tone and limits: DECIDED.** Spanish, English, or whatever the lead writes in? Does the agent tell the lead the verdict?
  > **Choice:**
  > - Fixed greeting in Spanish with the lead's name, no LLM call, introducing itself as a virtual assistant. Then it follows the lead's language.
  > - Informal, warm and brief, one question per message.
  > - Qualified: says so, and that the team will be in touch, with no promise of a date or a place. Not qualified: explains why, tactfully, and says they can start again if things change.
  > - Stays on topic: it only collects the qualification data and talks about the programs offered. Any other request is refused, and it returns to the pending question. If it does not know something about a program, it says so.
  > - Side panel and stored reason in English. The reason is written by code, not by the LLM.
  >
  > **Why:** approved by the developer; staying strictly on topic is the developer's requirement. **AI suggested:** everything else.
- **D21 Contact details: DECIDED, then reversed on 2026-12-29.** Does the app collect the lead's contact details?
  > **Choice:** no. The only way in is a link with the `contactId` of a contact that already exists in HubSpot. There is no form, no contact creation, no lookup by email and no question about follow-up permission. **Why:** the brief says to assume the lead has already been ingested, not to build lead intake, and to focus on the conversation and what happens in the CRM. **Rejected:** the form built first, which asked for name, email, phone and permission to contact, and created the contact if it was new. The developer had wanted it so that the sales team could get back to leads if a program's price or conditions changed. **AI suggested:** supporting only the link, when this was first discussed.
- **D11 Model and SDK: DECIDED.** Which OpenAI model, and the official SDK or an agent library?
  > **Choice:** `gpt-6-luna` with the official `openai` package and the Responses API, with response storage turned off because the chats contain personal data. If it fails the difficult test conversations, switch to `gpt-6.1-terra`. **Why:** contain the cost; it is cheap, and this is a technical test. **Rejected:** `gpt-6.1-terra` as the starting point (about ten times the price); an agent library (unnecessary for a single tool). **AI suggested:** the same.

## Before connecting HubSpot

- **D12 Which deal moves: DECIDED.** What if the contact has no deal, several deals, or one that is closed or in the last open stage?
  - Settled by the developer: tell the lead they have an open process, show its program, price and current step, and let them choose between continuing it and starting a new one. AI suggested leaving the deals alone and warning the team.
  - Settled: the choice is shown when a conversation is unfinished or over, when there are several open deals, or when the deal has already advanced. A single untouched deal goes straight to the chat. With no open deal, the lead can start one. Starting another creates a new deal and leaves the previous one alone. The deal stores its program in `program_of_interest` and its price in `amount`. Proposed by AI and approved by the developer.
- **D22 Program already in process: DECIDED.** What if the lead picks a program they already have open in another deal?
  > **Choice:** check it during the conversation, tell the lead, and do not go on with that program. Then show their name, email and phone and ask them to confirm. If something is wrong they can correct it, in the same message or in separate ones. Finally, delete the duplicate deal, so that the lead cannot go on with it. **Why:** the developer does not want the same process duplicated or followed twice.
  > **AI's details, open to change:**
  > - Code checks the open deals on every message and ignores the repeated program, so it can never reach a verdict. The lead is not marked as not qualified.
  > - Corrections are validated by code and saved to HubSpot at once, one by one. The agent only says a detail was changed if HubSpot accepted it.
  > - What is deleted is the duplicate deal, not the contact, which also holds the good process. Only a deal in the first stage can be deleted, and HubSpot keeps it in its recycle bin.
  > - It is deleted once the details are confirmed, because until then the lead can still use that deal for another program. If the lead leaves before confirming, the deal stays, with no program.
  > - Once confirmed, the agent says goodbye without suggesting other programs and the chat closes. If the lead asks for one that is not open before that, it goes on as usual.
  > - A deal that already carried the repeated program has its program and amount cleared. Two deals for the same program that are both in the first stage do not block each other. Closed deals do not count.
  >
  > **Accepted cost:** in this case only, the contact details are sent to OpenAI and shown in the chat. Anyone who opens the lead's link can see and change them; see D15.
- **D13 Repeat runs: DECIDED.** How do we avoid moving the same deal twice?
  > **Choice:** the agent only moves deals that are in the first stage. **Why:** it cannot move a deal twice, touch one the sales team is handling, or mark a sale as won. Proposed by AI and approved by the developer.
- **D14 Conversation storage: DECIDED.** Browser memory, a database, or HubSpot?
  > **Choice:** a text property on the contact, `conversation_transcript`, saved together with the answers. **Why:** it gives the traceability asked for in D4 without adding another system. **Rejected:** a HubSpot note (more calls, harder to resume from); a database (too much for this test). **AI suggested:** the same. **Limits:** starting again replaces the text, and earlier ones stay in the property's history; a conversation stops at 30,000 characters.

## Before delivery

- **D15 Deployment and access: DECIDED.** Localhost or deployed? If deployed, how do we stop strangers from opening a lead by ID or spending the OpenAI budget? Restarts are unlimited (D20).
  > **Choice:** localhost, shown in the video. **Why:** the developer did not add a reason; the brief accepts localhost. **Rejected:** deployed behind a password; deployed openly (anyone could see lead data and spend the OpenAI budget). **AI suggested:** deployed behind a password, with localhost as a valid option if time is short.
- **D16 Extras: DECIDED.** Which one, if any, is worth the time?
  > **Choice:** none. **Why:** the project already goes beyond the brief: "in progress" status, several processes per lead, duplicate detection. **AI suggested:** the same.
