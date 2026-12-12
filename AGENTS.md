# Repository guide

- Keep the public demo deterministic and free of external API credentials.
- Put workflow validation and execution rules in `src/engine.js`; the browser UI must not bypass them.
- Run `npm test` and `npm run build` after changes.
- Never commit secrets, enable paid services, or claim external deployment without verification.
