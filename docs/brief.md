# Brief

Our summary of the challenge. Items marked "Unclear" are not answered by the client; see decisions.md.

## Must do

1. Chat interface where one lead, identified by their HubSpot contact ID, talks to an LLM-powered agent.
2. Decide whether the lead is qualified or not qualified.
3. Write what was learned to the HubSpot contact.
4. Qualified: move the associated deal to the next pipeline stage. Not qualified: record it on the contact and leave the deal where it is.

## Qualification rules (all must hold)

| Rule | Unclear |
|---|---|
| Has Bachiller | Higher or equivalent studies |
| Does not need economic support (scholarship) | Paying in instalments, "it depends" |
| Available in the morning or evening | Both, or neither |
| Interested in an available program | Undecided, or a program not offered |

Programs: Master in Data Analytics, Master in Digital Marketing, Master in Education Management.

The conversation should be short. Location may be asked, since some programs are in person, but it is not a rule.

## Contact fields

Qualification status, highest education level, program of interest, availability, needs economic support, reason for the decision, and location (optional).

## Constraints

- TypeScript. Framework and libraries are free.
- A new HubSpot developer/test account with a sample contact and deal. The client suggests a private app token, no OAuth. HubSpot stopped allowing new private apps on 2026-10-26, so we use its replacement, a service key (also a bearer token).
- All of the app's LLM calls use the provided OpenAI key.
- Out of scope: lead intake (forms, imports, new-lead endpoints).

## Deliverables

- GitHub repository with decisions, architecture and how to run it.
- Explainer video in English, 5 minutes at most.
- Working demo. Localhost is enough; a deployment is a plus.

## What reviewers look at

End-to-end flow; prompts, tools and how the agent decides what to write to the CRM; code quality; decisions and their reasons; how AI tools were used; additions beyond the brief.
