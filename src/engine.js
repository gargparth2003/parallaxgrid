export const LIMITS = Object.freeze({ nodes: 20, edges: 40, calls: 10, input: 16_384, output: 32_768, retries: 3, duration: 30_000 });
import { DEFAULT_POLICY, evaluateRequest, isSuspiciousPrompt } from './policy.js';
import { createSimulationProvider } from './providers.js';
import { invokeWithRecovery } from './recovery.js';
export const STATES = Object.freeze(['Draft','Validating','Queued','Running','WaitingForApproval','Completed','Failed','Cancelled','TimedOut']);
const transitions = { Draft:['Validating'], Validating:['Queued','Failed'], Queued:['Running','Cancelled'], Running:['WaitingForApproval','Completed','Failed','Cancelled','TimedOut'], WaitingForApproval:['Running','Cancelled','Failed','TimedOut'], Completed:[], Failed:[], Cancelled:[], TimedOut:[] };
export function transition(run, state) {
  if (!transitions[run.state]?.includes(state)) throw new Error(`Invalid execution transition: ${run.state} → ${state}`);
  return { ...run, state, updatedAt: new Date().toISOString() };
}
export function validateWorkflow(w) {
  const errors=[];
  if (!w || typeof w !== 'object' || Array.isArray(w)) return ['Workflow must be an object'];
  if (!Array.isArray(w.nodes) || !Array.isArray(w.edges)) return ['Workflow requires nodes and edges arrays'];
  const {nodes, edges} = w;
  const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id);
  if (!validId(w.id) || typeof w.name !== 'string' || !w.name.trim() || w.name.length > 80) errors.push('Workflow requires a valid id and a name of 1–80 characters');
  if (w.version !== undefined && w.version !== 1) errors.push('Only workflow version 1 is supported');
  if (w.description !== undefined && (typeof w.description !== 'string' || w.description.length > 240)) errors.push('Description must be text up to 240 characters');
  if (!nodes.length || nodes.length>LIMITS.nodes) errors.push(`Workflow must have 1–${LIMITS.nodes} nodes`);
  if (edges.length>LIMITS.edges) errors.push(`Workflow exceeds ${LIMITS.edges} edges`);
  if (errors.length) return errors;
  const ids=new Set();
  for(const [index, n] of nodes.entries()) {
    if (!n || !validId(n.id)) { errors.push(`Node ${index + 1} requires a valid id`); continue; }
    if (ids.has(n.id)) errors.push(`Duplicate node id: ${n.id}`);
    ids.add(n.id);
    if (!['input','inspect','model','condition','approval','validate','result'].includes(n.type)) errors.push(`Unsupported type on node ${n.id}`);
    if (n.label !== undefined && (typeof n.label !== 'string' || !n.label.trim() || n.label.length > 80)) errors.push(`Node ${n.id} needs a display name of 1–80 characters`);
    if (n.position !== undefined && (!Number.isFinite(n.position?.x) || !Number.isFinite(n.position?.y) || Math.abs(n.position.x) > 100_000 || Math.abs(n.position.y) > 100_000)) errors.push(`Invalid position on node ${n.id}`);
    if (n.config?.instruction !== undefined && (typeof n.config.instruction !== 'string' || n.config.instruction.length > 240)) errors.push(`Node ${n.id} has an invalid task note`);
    if (n.config?.retries !== undefined && (!Number.isInteger(n.config.retries) || n.config.retries < 0 || n.config.retries > LIMITS.retries)) errors.push(`Node ${n.id} requires 0–${LIMITS.retries} retries`);
  }
  const edgeKeys=new Set();
  for(const e of edges) {
    if(!e || !ids.has(e.from)||!ids.has(e.to)) { errors.push('A connection references an unknown node'); continue; }
    if(e.from===e.to) errors.push(`Node cannot connect to itself: ${e.from}`);
    const key=`${e.from}→${e.to}`; if(edgeKeys.has(key)) errors.push(`Duplicate edge: ${key}`); edgeKeys.add(key);
  }
  if (errors.length) return errors;
  if(nodes.length){ const incoming=new Set(edges.map(e=>e.to)); if(nodes.filter(n=>!incoming.has(n.id)).length!==1) errors.push('Workflow must have exactly one entry node'); }
  const indegree=new Map(nodes.map(n=>[n.id,0])); for(const e of edges) if(indegree.has(e.to)) indegree.set(e.to,indegree.get(e.to)+1);
  const queue=[...indegree].filter(([,d])=>d===0).map(([id])=>id), order=[];
  while(queue.length){const id=queue.shift();order.push(id);for(const e of edges.filter(x=>x.from===id)){const d=indegree.get(e.to)-1;indegree.set(e.to,d);if(d===0)queue.push(e.to);}}
  if(order.length!==nodes.length) errors.push('Workflow contains a cycle');
  return errors;
}

const bytes = text => new TextEncoder().encode(text).length;

/** @param {any} workflow @param {any} input @param {{signal?:AbortSignal,onEvent?:(event:any)=>void,policy?:any,provider?:any,fallbackProvider?:any,onApproval?:(request:any)=>Promise<boolean>,retries?:number,durationMs?:number}} options */
export async function executeWorkflow(workflow, input, {
  signal, onEvent = () => {}, policy = DEFAULT_POLICY, provider = createSimulationProvider(),
  fallbackProvider = null, onApproval = null, retries = 2, durationMs = LIMITS.duration
} = {}) {
  const started = performance.now();
  const stop = new AbortController();
  const timeout = setTimeout(() => stop.abort(new Error('Execution timed out')), Math.min(durationMs, LIMITS.duration));
  const runSignal = signal ? AbortSignal.any([signal, stop.signal]) : stop.signal;
  const values = new Map();
  const pending = new Set();
  let nodeId;
  let calls = 0;
  let run = { id: crypto.randomUUID(), workflowId: workflow?.id, state: 'Draft', startedAt: new Date().toISOString() };
  const emit = (type, detail = {}) => onEvent({ runId: run.id, type, at: new Date().toISOString(), ...detail });
  const elapsed = () => Math.round((performance.now() - started) * 100) / 100;
  const state = (next, detail = {}) => {
    run = transition(run, next);
    emit('state', { state: next, durationMs: elapsed(), ...detail });
  };
  const result = () => ({ run, values: Object.fromEntries(values), durationMs: elapsed() });

  try {
    state('Validating');
    const errors = validateWorkflow(workflow);
    if (errors.length) throw new Error(errors.join('; '));
    const text = typeof input === 'string' ? input : JSON.stringify(input) ?? '';
    if (bytes(text) > LIMITS.input) throw new Error('Input exceeds 16 KB');
    const decision = evaluateRequest({ provider: provider.id, region: provider.region, input: text, policy });
    emit('policy', { state: decision.allowed ? 'Allowed' : 'Denied', provider: provider.id });
    if (!decision.allowed) throw new Error('Policy denied request: ' + decision.reasons.join('; '));
    state('Queued');
    runSignal.throwIfAborted();
    state('Running');
    const { nodes, edges } = workflow;
    for (const node of nodes) pending.add(node.id);

    while (pending.size) {
      runSignal.throwIfAborted();
      const node = nodes.find(n => pending.has(n.id) && edges.filter(e => e.to === n.id).every(e => values.has(e.from)));
      if (!node) throw new Error('Unable to resolve workflow dependencies');
      nodeId = node.id;
      pending.delete(nodeId);
      const parents = edges.filter(e => e.to === nodeId).map(e => values.get(e.from));
      let value = parents.length > 1 ? parents : parents[0] ?? decision.input;
      emit('node', { nodeId, state: 'Running' });

      if (node.type === 'inspect' && isSuspiciousPrompt(JSON.stringify(value))) {
        emit('policy', { nodeId, state: 'Denied', errorCategory: 'prompt-inspection' });
        throw new Error('Policy denied prompt injection or secret extraction request');
      }
      if (node.type === 'model') {
        if (++calls > Math.min(LIMITS.calls, policy.maxModelCalls)) throw new Error('Model call limit exceeded');
        const raw = typeof value === 'string' ? value : JSON.stringify(value);
        const request = node.config?.instruction ? node.config.instruction + '\n' + raw : raw;
        const response = await invokeWithRecovery({
          primary: provider, fallback: fallbackProvider, request: { input: request }, policy,
          retries: Math.max(0, Math.min(LIMITS.retries, node.config?.retries ?? retries)), signal: runSignal,
          onEvent: ({ type, ...detail }) => emit(type, { nodeId, ...detail })
        });
        value = { ...response, response: response.text, usage: { ...response.usage, outputChars: response.text.length } };
      }
      if (node.type === 'condition') value = { matched: Array.isArray(value) ? value.length > 0 : Boolean(value), value };
      if (node.type === 'approval') {
        state('WaitingForApproval', { nodeId });
        const approved = onApproval && await abortable(() => onApproval({ runId: run.id, nodeId, value }), runSignal);
        if (!approved) throw new Error('Human approval denied or not configured');
        state('Running', { nodeId });
      }
      runSignal.throwIfAborted();
      if (bytes(JSON.stringify(value)) > Math.min(LIMITS.output, policy.maxOutputBytes)) throw new Error('Output exceeds 32 KB');
      values.set(nodeId, value);
      emit('node', { nodeId, state: 'Completed' });
      nodeId = undefined;
    }
    state('Completed');
    return result();
  } catch (error) {
    const timedOut = stop.signal.aborted;
    const cancelled = signal?.aborted;
    const message = timedOut ? 'Execution timed out' : error.message;
    if (nodeId) emit('node', { nodeId, state: cancelled ? 'Cancelled' : 'Failed', errorCategory: message });
    for (const skipped of pending) emit('node', { nodeId: skipped, state: 'Skipped' });
    state(timedOut ? 'TimedOut' : cancelled && run.state !== 'Validating' ? 'Cancelled' : 'Failed', { errorCategory: message });
    if (cancelled && !timedOut) return result();
    if (timedOut) throw stop.signal.reason;
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function abortable(start, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(() => { signal.throwIfAborted(); return start(); }).then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort));
  });
}
