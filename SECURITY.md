# Security policy

## Public-demo boundary

Launch Crew is a buildathon demonstration, not a production multi-tenant service. The hosted demo deliberately displays recent campaign runs so reviewers can inspect persistence and agent handoffs.

Do not submit secrets, personal information, customer data, unreleased plans, or other confidential material to the public instance.

## Repository hygiene

This public release intentionally excludes:

- Hermes session transcripts and receipts;
- local runtime data and generated campaign files;
- `.env` files and credentials;
- Cloudflare account-specific configuration; and
- private operator configuration.

External service keys are read only from environment variables or Cloudflare Worker secrets.

## Known demo limitations

- State is shared globally rather than partitioned per user or tenant.
- Recent campaign inputs and outputs are public by design.
- The review action proves a human-in-the-loop interaction, but it is not an authenticated enterprise approval.
- The demo does not include rate limiting, bot mitigation, data deletion controls, or an SLA.

Before production use, add authentication, tenant isolation, authenticated approvals, rate limits, abuse controls, audit logs, retention policies, deletion workflows, and service-specific threat modeling.

## Reporting a vulnerability

Do not include exploit details or secrets in a public GitHub issue. Report security concerns privately through the contact method on the repository owner's GitHub profile.
