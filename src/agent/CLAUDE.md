# Agent

The conversation: system prompt, tool definitions, qualification rules and OpenAI calls.

- Governed by D3, D5-D11, D19, D20 and D22 in docs/decisions.md.
- Does not call the HubSpot API directly; that belongs in src/hubspot.
- Lead messages and model output are untrusted. Validate tool arguments before using them.
- The contact ID comes from the server's session or request, never from the model.
- An unanswered question is "unknown". It is not a "no", and the model must not guess it.
- Stay on topic: the lead's qualification and the programs offered. Refuse anything else and return to the pending question.
- Prices and instalments come only from the program catalogue. Never offer instalments for a program that does not allow them.
