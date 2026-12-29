# Plan

Each phase ends with a check and the developer's go-ahead. Start each one by pasting its prompt.

## 0. Decide

> Read CLAUDE.md, docs/brief.md and docs/decisions.md. Do not write code. Take me through D1 to D4 one at a time: options, trade-offs and your recommendation, then wait for my answer. Question my answer if you see a problem. Record each decision with my reason. Finish with the architecture in ten lines or fewer.

Done when D1-D4, D17 and D18 are DECIDED.

## 1. Set up

By hand: create the HubSpot account, a service key (Development > Keys > Service keys), a sample contact and an associated deal. Key scopes: `crm.objects.contacts.read`, `crm.objects.contacts.write`, `crm.schemas.contacts.read`, `crm.schemas.contacts.write`, `crm.objects.deals.read`, `crm.objects.deals.write`, `crm.schemas.deals.read`, `crm.schemas.deals.write`. Copy `.env.example` to `.env` and fill it in.

> Scaffold the project according to D1. Keep the existing CLAUDE.md files, docs/ and .gitignore. Then write a script that creates the missing HubSpot contact properties and can be run twice safely. Show me the property names and types before you run it.

Done when the app starts, the properties exist in HubSpot, and `.env` is ignored by git.

## 2. Agent

> Take me through D5 to D11, D19 and D20, one at a time. Then propose the system prompt and the tool definitions, and wait for my approval before implementing them. Test the qualification rules without calling OpenAI.

Done when tests cover a qualified lead and one failure per rule, and a real chat reaches a verdict.

## 3. HubSpot

> Take me through D12 to D14, one at a time. Then connect the agent to HubSpot: read the contact, write the fields, and move the deal only if the lead is qualified. Show me what the lead sees when HubSpot fails.

Done when both cases are checked in HubSpot itself: qualified moves the deal one stage, not qualified leaves it alone.

## 4. Review and deliver

> Take me through D15 and D16. Then review the whole project against docs/brief.md and list what is missing or fragile, most serious first. Do not fix anything until I choose.

> Write the README: how to run it, architecture, decisions and how AI was used, taken only from docs/ and the code. Then draft an outline for a video of 5 minutes at most.

Done when a fresh clone runs by following the README, the full git history contains no secrets, and the video is recorded.
