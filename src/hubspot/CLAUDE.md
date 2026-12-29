# HubSpot

The only code that talks to the HubSpot API. Server-side only.

- Governed by D4, D12-D14, D17, D18, D21 and D22 in docs/decisions.md.
- Contains no qualification logic; it receives the verdict.
- Read pipelines and stage order from the API. Do not hard-code stage IDs or infer the order from names.
- Report failed writes to the caller. Never let the agent say something was saved when it was not.
