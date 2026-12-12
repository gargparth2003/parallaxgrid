import { evaluateRequest, DEFAULT_POLICY } from './policy.js';
export async function invokeWithRecovery({primary,fallback,request,retries=2,policy=DEFAULT_POLICY,onEvent=()=>{},delay=attempt=>Math.min(100*2**attempt,1000),signal}){
 let lastError;
 for(let attempt=0;attempt<=retries;attempt++){
  if(signal?.aborted)throw new Error('Cancelled');
  try{return await primary.breaker.execute(()=>primary.infer({...request,signal}));}
  catch(error){lastError=error;if(signal?.aborted)throw new Error('Cancelled');if(attempt<retries){onEvent({type:'retry',provider:primary.id,attempt:attempt+1,category:'provider-error'});await delay(attempt,signal);}}
 }
 if(!fallback)throw lastError;
 const decision=evaluateRequest({provider:fallback.id,region:fallback.region,input:request.input,policy});
 if(!decision.allowed){onEvent({type:'failover-denied',from:primary.id,to:fallback.id,reasons:decision.reasons});throw new Error('Fallback denied by policy: '+decision.reasons.join('; '));}
 onEvent({type:'failover',from:primary.id,to:fallback.id});
 return fallback.breaker.execute(()=>fallback.infer({...request,input:decision.input,signal}));
}
