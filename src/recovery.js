import { evaluateRequest, DEFAULT_POLICY } from './policy.js';

export function abortableDelay(ms, signal) {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export async function invokeWithRecovery({
  primary, fallback, request, retries = 2, policy = DEFAULT_POLICY, onEvent = () => {},
  delay = (attempt, signal) => abortableDelay(Math.min(100 * 2 ** attempt, 1000), signal), signal
}) {
  async function invoke(provider) {
    const decision = evaluateRequest({ provider: provider.id, region: provider.region, input: request.input, policy });
    if (!decision.allowed) throw new Error('Policy denied provider request: ' + decision.reasons.join('; '));
    const before = provider.breaker.state;
    try {
      return await provider.breaker.execute(async () => {
        const response = await provider.infer({ input: decision.input, signal });
        if (typeof response?.text !== 'string' || response.provider !== provider.id) {
          throw Object.assign(new Error('Invalid provider response'), { category: 'invalid-response' });
        }
        return { ...response, text: evaluateRequest({ input: response.text }).input };
      });
    } finally {
      if (provider.breaker.state !== before) onEvent({ type: 'circuit-breaker', provider: provider.id, state: provider.breaker.state });
    }
  }

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    signal?.throwIfAborted();
    try {
      return await invoke(primary);
    } catch (error) {
      signal?.throwIfAborted();
      lastError = error;
      if (attempt < retries) {
        onEvent({ type: 'retry', provider: primary.id, attempt: attempt + 1, errorCategory: error.category ?? 'provider-error' });
        await delay(attempt, signal);
      }
    }
  }
  onEvent({ type: 'retry-exhausted', provider: primary.id, errorCategory: lastError?.category ?? 'provider-error' });
  if (!fallback) throw lastError;
  const decision = evaluateRequest({ provider: fallback.id, region: fallback.region, input: request.input, policy });
  if (!decision.allowed) {
    onEvent({ type: 'failover-denied', from: primary.id, to: fallback.id, errorCategory: decision.reasons.join('; ') });
    throw new Error('Fallback denied by policy: ' + decision.reasons.join('; '));
  }
  onEvent({ type: 'failover', from: primary.id, to: fallback.id });
  return invoke(fallback);
}
