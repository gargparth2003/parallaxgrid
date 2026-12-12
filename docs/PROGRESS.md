# ParallaxGrid V8 engineering evidence

Updated 13 December 2026.

## Product changes

- Reviewed the previous public app in Chromium. Overview mirrored the editor, runtime history stored individual events without grouping, and Security and Pipelines offered little beyond a raw result or configuration note.
- Replaced the dark shell with light surfaces, a compact workspace navigator, a request path and quick actions. The editor has a template library, a draggable graph, and node settings. Mobile uses a navigation drawer and stacked panels.
- Workflow configuration and graph edits feed the shared engine. Browser persistence uses versioned records. Legacy per-template saves are read when valid, and obsolete flat execution events are excluded. Requests and outputs stay out of persistent run history.
- A run now exposes its real policy events, queued and terminal states, node progress, approvals, cancellations, retry and breaker decisions, and fallback. Operations filters those records and can start deliberate local provider faults.
- Pipelines shows a verified, dated GitHub Actions snapshot with its SHA and job logs. The snapshot refers to the commit shown on that page.

## Verification

- All 16 Node engine tests, TypeScript checking, and the production build passed. All 15 Chromium tests passed against the built preview. They cover the requested user journeys, all five destinations, all four original templates, and the added approval example. The responsive run checks 1440, 1280, 1024, 768, 390 and 360 px.
- All 15 tests also passed against the public Vercel alias. A separate public browser check exercised pointer node drag and connection, eight policy scenarios, six provider fault paths, and focus return from the developer dialog. The case study’s new screenshot loaded on desktop and mobile.
- Automated axe coverage applies WCAG 2.1 A/AA rules on the five destinations and the inspected denial, approval, and execution-detail states.
- The locked dependency tree has zero reported npm audit vulnerabilities. Gitleaks checks repository history and staged source. See the linked GitHub Actions run in Pipelines for CI status.
- 100 in-process secure-request runs on Node v26.13.1, macOS ARM64 measured p50 0.050 ms, p95 0.217 ms, mean 0.137 ms. Browser pacing and provider latency are outside that measurement.
- Lighthouse 13.8 mobile lab run against an isolated local production preview measured 100 performance and 100 accessibility. A concurrent run measured 65 and 100 during local build and test activity.
- The V8 implementation commit `0b898f6` passed [ParallaxGrid CI](https://github.com/gargparth2003/parallaxgrid/actions/runs/49017634378). Portfolio commit `4826e2d` passed [Portfolio quality](https://github.com/gargparth2003/cloud-workspace/actions/runs/49017633087).
- [Previous public desktop](evidence/baseline/overview-desktop.png) · [Previous public mobile](evidence/baseline/overview-mobile.png) · [V8 editor](evidence/parallaxgrid-workflows.png) · [V8 mobile editor](evidence/parallaxgrid-workflows-mobile.png)

## Scope

The production app is a static browser simulation on the existing Vercel Hobby project. Persistent data stays on the device. AWS Bedrock, Azure AI and Vertex are reference entries. Authenticated server execution, cloud credentials, real tool invocation, and durable audit storage remain outside the demo.

[Public app](https://parallaxgrid-parth.vercel.app) · [Case study](https://parthgarg.vercel.app/projects/parallaxgrid) · [GitHub Actions](https://github.com/gargparth2003/parallaxgrid/actions)
