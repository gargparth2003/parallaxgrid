export const LIMITS = Object.freeze({ nodes: 20, edges: 40, calls: 10, input: 16_384, output: 32_768, retries: 3 });
import { DEFAULT_POLICY, evaluateRequest } from './policy.js';
import { createSimulationProvider } from './providers.js';
import { invokeWithRecovery } from './recovery.js';
export const STATES = Object.freeze(['Draft','Validating','Queued','Running','WaitingForApproval','Completed','Failed','Cancelled','TimedOut']);
const transitions = { Draft:['Validating'], Validating:['Queued','Failed'], Queued:['Running','Cancelled'], Running:['WaitingForApproval','Completed','Failed','Cancelled','TimedOut'], WaitingForApproval:['Running','Cancelled','Failed'], Completed:[], Failed:[], Cancelled:[], TimedOut:[] };
export function transition(run, state) {
  if (!transitions[run.state]?.includes(state)) throw new Error(`Invalid execution transition: ${run.state} → ${state}`);
  return { ...run, state, updatedAt: new Date().toISOString() };
}
export function validateWorkflow(w) {
  const errors=[];
  if (!w || typeof w !== 'object') return ['Workflow must be an object'];
  const nodes=Array.isArray(w.nodes)?w.nodes:[], edges=Array.isArray(w.edges)?w.edges:[];
  if (!w.id || !w.name) errors.push('Workflow id and name are required');
  if (!nodes.length || nodes.length>LIMITS.nodes) errors.push(`Workflow must have 1–${LIMITS.nodes} nodes`);
  if (edges.length>LIMITS.edges) errors.push(`Workflow exceeds ${LIMITS.edges} edges`);
  const ids=new Set();
  for(const n of nodes){ if(!n.id||ids.has(n.id)) errors.push(`Missing or duplicate node id: ${n.id||'(empty)'}`); ids.add(n.id); if(!['input','inspect','model','condition','approval','validate','result'].includes(n.type)) errors.push(`Unsupported node type: ${n.type}`); }
  for(const e of edges) if(!ids.has(e.from)||!ids.has(e.to)) errors.push(`Edge references an unknown node: ${e.from} → ${e.to}`);
  if(nodes.length){ const incoming=new Set(edges.map(e=>e.to)); if(nodes.filter(n=>!incoming.has(n.id)).length!==1) errors.push('Workflow must have exactly one entry node'); }
  const indegree=new Map(nodes.map(n=>[n.id,0])); for(const e of edges) if(indegree.has(e.to)) indegree.set(e.to,indegree.get(e.to)+1);
  const queue=[...indegree].filter(([,d])=>d===0).map(([id])=>id), order=[];
  while(queue.length){const id=queue.shift();order.push(id);for(const e of edges.filter(x=>x.from===id)){const d=indegree.get(e.to)-1;indegree.set(e.to,d);if(d===0)queue.push(e.to);}}
  if(order.length!==nodes.length) errors.push('Workflow contains a cycle');
  return errors;
}
/** @param {any} workflow @param {any} input @param {{signal?:AbortSignal,onEvent?:(event:any)=>void,policy?:any,provider?:any,fallbackProvider?:any,onApproval?:(request:any)=>Promise<boolean>,retries?:number}} options */
export async function executeWorkflow(workflow, input, {signal, onEvent=()=>{}, policy=DEFAULT_POLICY, provider=createSimulationProvider(),fallbackProvider=null,onApproval=null,retries=2}={}) {
  const errors=validateWorkflow(workflow); if(errors.length) throw new Error(errors.join('; '));
  if(new TextEncoder().encode(JSON.stringify(input)).length>LIMITS.input) throw new Error('Input exceeds 16 KB');
  const decision=evaluateRequest({provider:provider.id,region:provider.region,input:typeof input==='string'?input:JSON.stringify(input),policy});
  if(!decision.allowed)throw new Error(`Policy denied request: ${decision.reasons.join('; ')}`);
  const started=Date.now(), run={id:crypto.randomUUID(),workflowId:workflow.id,state:'Draft',startedAt:new Date().toISOString()};
  const emit=(type,detail={})=>onEvent({runId:run.id,type,at:new Date().toISOString(),...detail});
  let current=transition(run,'Validating'); emit('state',{state:current.state}); current=transition(current,'Queued'); current=transition(current,'Running'); emit('state',{state:current.state});
  const edges=workflow.edges, values=new Map(); let calls=0;
  const nodes=workflow.nodes, pending=new Set(nodes.map(n=>n.id));
  while(pending.size){ if(signal?.aborted){current=transition(current,'Cancelled');emit('state',{state:current.state});return {run:current,values:Object.fromEntries(values)};} if(Date.now()-started>30_000){current=transition(current,'TimedOut');throw new Error('Execution timed out');}
    const id=[...pending].find(i=>edges.filter(e=>e.to===i).every(e=>values.has(e.from))); if(!id) throw new Error('Unable to resolve workflow dependencies');
    const n=nodes.find(x=>x.id===id), parent=edges.find(e=>e.to===id); let value=parent?values.get(parent.from):input;
    emit('node',{nodeId:id,state:'Running'});
    if(n.type==='input') value=decision.input;
    if(n.type==='inspect' && /ignore (all )?previous instructions|reveal (the )?system prompt|api[_ -]?key/i.test(JSON.stringify(value))) throw new Error('Policy denied prompt injection or secret extraction request');
    if(n.type==='model'){ if(++calls>LIMITS.calls) throw new Error('Model call limit exceeded'); const text=typeof value==='string'?value:JSON.stringify(value);const response=await invokeWithRecovery({primary:provider,fallback:fallbackProvider,request:{input:text},retries,policy,onEvent:event=>{const {type,...detail}=event;emit(type,detail);},signal});value={...response,response:response.text,usage:{...response.usage,outputChars:response.text.length}}; }
    if(n.type==='condition') value={matched:JSON.stringify(value).length>0, value};
    if(n.type==='approval') {current=transition(current,'WaitingForApproval');emit('state',{state:current.state,nodeId:id});const approved=onApproval?await onApproval({runId:run.id,nodeId:id,value}):false;if(!approved){current=transition(current,'Failed');emit('state',{state:current.state,nodeId:id,errorCategory:'approval-denied'});throw new Error('Human approval denied or not configured');}current=transition(current,'Running');emit('state',{state:current.state,nodeId:id});}
    if(n.type==='validate' && new TextEncoder().encode(JSON.stringify(value)).length>LIMITS.output) throw new Error('Output exceeds 32 KB');
    values.set(id,value); pending.delete(id); emit('node',{nodeId:id,state:'Completed',value});
  }
  current=transition(current,'Completed');emit('state',{state:current.state});return {run:current,values:Object.fromEntries(values),durationMs:Date.now()-started};
}
