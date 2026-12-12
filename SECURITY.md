# Security

## Demo threat model

The public static demo is an untrusted browser session. It has no privileged backend, provider credentials, external AI calls or arbitrary tool execution. Workflow import data is validated against graph limits and rendered with escaped labels. The local Node server binds to loopback, rejects traversal segments and sends a restrictive Content Security Policy and `nosniff` header.

The engine enforces graph node/edge, input/output, model-call and duration bounds and an explicit simulation provider/region policy. Secret-pattern redaction and prompt-injection inspection are heuristic defense-in-depth controls; they are not complete detectors. Browser policies and localStorage are demonstrations, not production authorization or durable audit controls.

## Production requirements

Before adding real providers, use server-side identity and authorization, per-tenant budgets, isolated secrets, provider/region allowlists, egress controls, durable tamper-resistant audit records, abuse monitoring, schema validation, rate limiting and independent security review. Keep cloud adapters disabled until those controls and credentials are configured. No cloud connection or security certification is claimed by this repository.

Report vulnerabilities privately to the repository owner; do not include secrets or exploit third-party systems.
