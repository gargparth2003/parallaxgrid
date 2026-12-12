# ParallaxGrid release checkpoint

Updated: 2026-12-12

## Verified

- React 19, TypeScript, Vite and React Flow client with five destinations and an interactive canvas.
- Four deterministic, credential-free DAG templates; graph connection and movement affect actual workflow validation and execution.
- Simulation only; no external model calls or provider credentials.
- Local production build passes; strict TypeScript check passes.
- Unit tests: 11/11 pass. Playwright: 5/5 pass locally, covering execution, security checks, mobile layout, a full axe WCAG 2.1 A/AA scan on Overview, node creation and validated JSON import.
- npm audit: 0 vulnerabilities. Gitleaks full-tree scan: no findings (generated dist and browser artifacts are allowlisted).
- Benchmark, latest run of 100 local simulations on Node v26.13.1 macOS ARM64: p50 0.029 ms, p95 0.135 ms, mean 0.167 ms, 5,991 runs/s. This excludes model/provider latency.
- Screenshot: docs/evidence/parallaxgrid-overview.png.
- GitHub: https://github.com/gargparth2003/parallaxgrid; commit afed577 CI run 49006509502 passed.
- Vercel Hobby deployment: https://parallaxgrid-parth.vercel.app is READY; latest live browser suite passes 5/5.
- Portfolio: https://parthgarg.vercel.app/projects/parallaxgrid; portfolio commit d6fbf37; quality run 49006210329 passed; route/image return HTTP 200.
- LinkedIn package is under docs/launch/.

## Explicitly incomplete

- AWS Bedrock, Azure AI and Google Vertex adapters are reference-only; no cloud connections.
- Generic bounded retry, allowlist-checked fallback, approval callback and cancellation signal are implemented in the shared engine; UI approval uses a browser confirm dialog. No authenticated server runtime, provider timeout/rate-limit simulation, or durable audit store.
- Workflow JSON import, duplication, node add/delete/connect/move and workflow naming work; node labels/properties are not editable through a properties drawer.
- CI has passed on GitHub for commit 52920b2.
- No tagged v1.0.0 release yet.
- Deployment is free-tier Vercel Hobby; no paid resources provisioned. Verify current platform usage if usage grows.

## Remaining before calling v1.0.0 complete

1. Cloud provider adapters and credentials-backed contract boundaries are not implemented.
2. No actual timeout/rate-limit/invalid-response or policy-denied fallback simulation controls.
3. No durable server-side execution/audit state or production authorization.
4. Axe scanned the Overview page for WCAG 2.1 A/AA; no formal site-wide conformance audit.
5. Do not tag v1.0.0 until these explicitly unmet acceptance items are resolved.

Latest ParallaxGrid commit: afed577. Portfolio commit: d6fbf37.
