# Architecture decisions

- Keep v1 compact: dependency-free Node static server and browser UI.
- The workflow engine is a small ES module shared by the app and Node tests.
- Public execution uses deterministic simulation only; provider cards are explicit about unconnected status.
- No credentials or outbound AI calls are required.
- Validation bounds graph size, checks references and cycles, and execution limits input, output, calls and duration.
- This is a portfolio demo, not a hardened multi-tenant production service.
