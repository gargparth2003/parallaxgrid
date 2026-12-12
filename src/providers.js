import { createCircuitBreaker } from './policy.js';
import { abortableDelay } from './recovery.js';

export function createSimulationProvider({ id = 'simulation', region = 'local', delayMs = 0, fail = false, fault = '' } = {}) {
  return {
    id, models: ['deterministic-v1'], capabilities: ['text-generation'], region,
    pricing: { unit: 'INR', amount: 0 }, breaker: createCircuitBreaker(),
    async infer({ input, signal }) {
      signal?.throwIfAborted();
      if (fault === 'timeout') {
        const deadline = AbortSignal.timeout(220);
        try {
          await abortableDelay(1500, signal ? AbortSignal.any([signal, deadline]) : deadline);
        } catch (error) {
          signal?.throwIfAborted();
          throw Object.assign(new Error('Simulated provider timed out'), { category: 'timeout' });
        }
      }
      if (delayMs) await abortableDelay(delayMs, signal);
      if (fail || fault === 'unavailable') throw Object.assign(new Error('Simulated provider unavailable'), { category: 'unavailable' });
      if (fault === 'rate-limit') throw Object.assign(new Error('Simulated provider rate limit'), { category: 'rate-limit' });
      if (fault === 'invalid-response') return { provider: id };
      return { provider: id, model: 'deterministic-v1', text: `Simulation result: ${String(input).slice(0, 500)}`, usage: { inputChars: String(input).length } };
    }
  };
}
export const CLOUD_ADAPTER_STATUS = Object.freeze({
  bedrock: 'Reference only; credentials and official SDK adapter not configured',
  azure: 'Reference only; credentials and official SDK adapter not configured',
  vertex: 'Reference only; credentials and official SDK adapter not configured'
});
