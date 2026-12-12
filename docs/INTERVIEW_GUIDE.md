# ParallaxGrid interview guide

Questions are grounded in the current implementation. Areas marked as limitations should be answered candidly; cloud adapters and a React canvas are not implemented.

1. Why is the demo deterministic instead of calling a live model?
2. How does `validateWorkflow` reject cycles?
3. What is the time complexity of the current topological execution loop?
4. Which graph limits are enforced by the engine?
5. How does the execution state machine reject terminal restarts?
6. What does the simulation provider contract return?
7. Why are cloud provider cards marked disconnected?
8. How does the default provider allowlist work?
9. What are the limitations of the prompt injection heuristic?
10. Which synthetic credential patterns does redaction recognize?
11. Why is browser-side policy not an authorization boundary?
12. How are imported workflow labels protected from HTML injection?
13. How does JSON import validation handle invalid graphs?
14. What data is persisted in browser localStorage?
15. What would change to provide durable execution history?
16. How are execution events represented?
17. How is the circuit breaker opened and reset?
18. Where would bounded retry logic belong?
19. How would a safe fallback policy be modeled?
20. What would cancellation need to interrupt in an actual provider call?
21. How can idempotency be added for remote side effects?
22. What distinguishes an adapter contract test from a live connection test?
23. How would workload identity be used for Bedrock?
24. How would Azure managed identity be scoped?
25. How would GCP workload identity federation avoid static keys?
26. What egress restrictions help prevent SSRF?
27. Why does the local server bind to loopback?
28. What does the Content Security Policy restrict?
29. What limitations remain in the hand-written static server?
30. How would you add typed request schemas?
31. What does the GitHub Actions workflow actually verify?
32. Why did the local npm audit not run?
33. What does the benchmark measure and omit?
34. Why is benchmark throughput not provider throughput?
35. How would Playwright improve confidence in the UI?
36. What accessibility checks should be added?
37. How would you separate private cloud adapters from public browser code?
38. What threat model applies to imported workflow files?
39. How would you implement multi-tenant isolation?
40. Which production claims are intentionally not made?
