# ParallaxGrid

ParallaxGrid is a browser demo for building AI workflows and inspecting their execution. Run a template to see policy checks, node transitions, retries, fallback, or a human approval checkpoint. All inference is deterministic and local.

[Live demo](https://parallaxgrid-parth.vercel.app) · [Portfolio case study](https://parthgarg.vercel.app/projects/parallaxgrid) · [GitHub Actions](https://github.com/gargparth2003/parallaxgrid/actions)

![ParallaxGrid workflow editor with a secure request graph, template library, and inspector](docs/evidence/parallaxgrid-workflows.png)

[Overview](docs/evidence/parallaxgrid-overview.png) · [Security](docs/evidence/parallaxgrid-security.png) · [Operations](docs/evidence/parallaxgrid-operations.png) · [Pipelines](docs/evidence/parallaxgrid-pipelines.png) · [Mobile editor](docs/evidence/parallaxgrid-workflows-mobile.png)

## Try it

1. Choose **Run example workflow** on Overview. Review the result or expand the node output. Open **Operations** to inspect the recorded run.
2. Open **Workflows** to edit nodes and connections. **Save** keeps a verified graph in this browser. **Export** produces a version 1 JSON file. Under **More actions**, you can delete a saved copy or reset the demo.
3. Open **Security** and choose a scenario. Try **Synthetic secret** or **Disallowed region**. Open **Operations** to run a provider fault and inspect retries and fallback.
4. Select **Human Approval Review** and run it. Approve, reject, or cancel at the checkpoint.

## Run locally

Use Node.js 22 or newer. The demo requires no API key.

```sh
npm ci
npm start -- --port 4173
# open http://127.0.0.1:4173
```

Run `npm run typecheck`, `npm test`, and `npm run build`. Install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`. The same suite accepts `BASE_URL` for testing a deployment. Run `npm run benchmark` to measure in-process execution without demonstration pacing.

## What works

- Five app destinations: Overview, Workflows, Security, Operations and Pipelines.
- Four original workflows and a fifth approval example. The editor supports node and connection changes, validation, local save and reload, duplicate, delete, and versioned JSON import and export.
- The shared engine enforces graph and execution bounds, runs the edited graph, and reports node states, approvals, cancellations, and provider recovery.
- Operations stores execution metadata on the device and leaves request and result contents in the active session. Pipelines includes a dated GitHub Actions snapshot and links to the run and job logs.

## Architecture and limitations

The UI uses React, TypeScript, Vite and React Flow. The browser and Node tests share `src/engine.js`. AWS Bedrock, Azure AI and Google Vertex appear as architecture references. The public deployment is static on Vercel Hobby, with no backend credentials, billable inference, or durable audit store. Pattern based redaction and prompt inspection cover the demonstrated rules. Use synthetic input.

See [security controls](SECURITY.md), [architecture decisions](docs/ARCHITECTURE_DECISIONS.md), [progress](docs/PROGRESS.md), [infrastructure references](infra/) and [interview guide](docs/INTERVIEW_GUIDE.md).
