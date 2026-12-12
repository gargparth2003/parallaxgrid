# LinkedIn launch draft

I built ParallaxGrid, a small AI workflow orchestration control plane focused on the engineering around model calls: bounded DAG execution, provider boundaries, policy checks, failure handling and audit events.

The public demo is deliberately simulation-only. It runs four credential-free templates and has an interactive graph editor built with React Flow. The engine checks workflow graphs and limits execution size; the demo also includes synthetic secret redaction and a circuit-breaker primitive. It does not connect to AWS, Azure, Google Cloud or paid AI APIs.

Current verification: 8 engine tests and 3 Playwright browser tests pass; the Vite production build passes; npm audit reports 0 vulnerabilities. A 100-run local simulation benchmark measured sub-millisecond in-process latency, which is not a measure of real model performance.

I wanted to explore how orchestration safety can be made visible and testable without requiring cloud credentials or paid infrastructure. The project is still a demo, with production provider adapters and hosted deployment as known gaps.

Repository: https://github.com/gargparth2003/parallaxgrid
Live demo: https://parallaxgrid-parth.vercel.app
Portfolio case study: https://parthgarg.vercel.app/projects/parallaxgrid

#AIEngineering #CloudSecurity #DevSecOps #OpenSource
