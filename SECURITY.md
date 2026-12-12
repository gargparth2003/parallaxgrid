# Security

## Demo threat model

The public static demo runs in an untrusted browser session. Vercel sends Content Security Policy, frame restrictions and `nosniff` headers. The runtime has no privileged backend, provider credentials, external AI calls or arbitrary tool execution. Imported workflows are validated and normalized before use. React renders labels as text.

The engine enforces graph, input, output, model call, retry and duration bounds. It checks the provider and region before primary and fallback calls. Recognized secret patterns are redacted. Browser history retains execution metadata and excludes request and response payloads. The heuristic prompt inspector and local policies demonstrate specific rules. Production authorization and durable auditing require a separate server runtime.

## Production requirements

Before adding real providers, use server-side identity and authorization, per-tenant budgets, isolated secrets, provider/region allowlists, egress controls, durable tamper-resistant audit records, abuse monitoring, schema validation, rate limiting and independent security review. Keep cloud adapters disabled until those controls and credentials are configured. No cloud connection or security certification is claimed by this repository.

Report vulnerabilities privately to the repository owner; do not include secrets or exploit third-party systems.
