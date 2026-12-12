# ParallaxGrid release checkpoint

Updated: 2026-12-12

## Verified

- React 19, TypeScript, Vite and React Flow client with five destinations and an interactive canvas.
- Four deterministic, credential-free DAG templates; graph connection and movement affect actual workflow validation and execution.
- Simulation only; no external model calls or provider credentials.
- Local production build passes; strict TypeScript check passes.
- Unit tests: 8/8 pass. Playwright: 5/5 pass locally, covering execution, security checks, mobile layout, axe serious/critical findings, node creation and validated JSON import.
- npm audit: 0 vulnerabilities. Gitleaks full-tree scan: no findings (generated dist and browser artifacts are allowlisted).
- Benchmark, latest run of 100 local simulations on Node v26.13.1 macOS ARM64: p50 0.035 ms, p95 0.176 ms, mean 0.119 ms, 8,436 runs/s. This excludes model/provider latency.
- Screenshot: docs/evidence/parallaxgrid-overview.png.
- GitHub: https://github.com/gargparth2003/parallaxgrid; CI run 49004014857 passed before latest add/import/accessibility work; latest run remains to be checked.
- Vercel Hobby deployment: https://parallaxgrid-parth.vercel.app returns HTTP 200; screenshot asset returns HTTP 200. Redeploy the latest commit before final live browser verification.
- Portfolio: https://parthgarg.vercel.app/projects/parallaxgrid; portfolio commit 12993f9; quality workflow 49004720005 passed; route and image verified HTTP 200. Latest screenshot refresh remains to be pushed.
- LinkedIn package is under docs/launch/.

## Explicitly incomplete

- AWS Bedrock, Azure AI and Google Vertex adapters are reference-only; no cloud connections.
- No authenticated server runtime, policy-approved provider failover, bounded retry orchestration, human approval UX, provider timeout/rate-limit simulation, or durable audit store.
- Workflow JSON import and duplication now work, but node labels/properties are not editable through a properties drawer.
- CI has passed on GitHub; latest revision must be pushed and rerun after the accessibility label update.
- No tagged v1.0.0 release yet.
- Deployment is free-tier Vercel Hobby; no paid resources provisioned. Verify current platform usage if usage grows.

## Next actions

1. Finish the UI interaction polish, refresh local and live browser checks, and rebuild.
2. Update docs with final verified numbers and commit/push.
3. Wait for GitHub CI and Vercel to go Ready; smoke test the production URL.
4. Create v1.0.0 release only if remaining acceptance gates are satisfied; otherwise accurately report gaps.
5. Preserve the already published portfolio case study and its successful quality run.

Latest ParallaxGrid commit: 1a3499c before pending polish. Portfolio commit: 12993f9.
