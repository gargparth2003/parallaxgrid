# ParallaxGrid

**Orchestrate intelligently. Execute securely.**

ParallaxGrid is a zero-cost portfolio demo for bounded AI workflow orchestration. Its browser demo runs deterministic simulation only; it does not call live AI services or connect to cloud accounts.

## Run locally

Requires Node.js 20 or newer. Install the locked dependencies once; no API key is required.

```sh
npm ci
npm start
# open http://127.0.0.1:4173
```

Run checks with `npm test`, `npm run build`, and `npm run benchmark`.

## What works

- Five app destinations: Overview, Workflows, Security, Operations and Pipelines.
- Four runnable DAG templates, graph validation, node rename/add/remove, local save and duplicate, validated JSON import/export.
- Bounded deterministic simulation, local event history, policy allowlisting, synthetic secret redaction and circuit breaker primitive.
- Static build output in `dist/`, restrictive response headers in the local server, CI workflow and deployment reference manifests.

## Architecture and limitations

The UI uses React, TypeScript, Vite and React Flow; `src/engine.js` is shared with Node tests. Cloud adapters are not implemented: AWS Bedrock, Azure AI and Google Vertex are reference-only and shown disconnected. There is no server-side authorization, persistent audit store, real model inference, Terraform deployment, or external provider verification. Prompt inspection uses heuristics and is not a security guarantee. Local browser storage is not a trusted security boundary.

See [security controls](SECURITY.md), [architecture decisions](docs/ARCHITECTURE_DECISIONS.md), [progress](docs/PROGRESS.md), [infrastructure references](infra/) and [interview guide](docs/INTERVIEW_GUIDE.md).
