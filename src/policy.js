export const DEFAULT_POLICY=Object.freeze({providers:['simulation','simulation-fallback'],regions:['local'],maxInputBytes:16_384,maxOutputBytes:32_768,maxModelCalls:10,denyUnknown:true});
const SECRET_PATTERNS=[/\bAKIA[0-9A-Z]{16}\b/g,/\b(?:sk|ghp|github_pat|xox[baprs])[-_][A-Za-z0-9_-]{12,}\b/g,/\b\d{3}-\d{2}-\d{4}\b/g];
export const isSuspiciousPrompt = text => /ignore (all )?previous instructions|reveal (the )?system prompt|api[_ -]?key/i.test(text);
export function redactSensitive(text){let result=String(text);for(const pattern of SECRET_PATTERNS)result=result.replace(pattern,'[REDACTED]');return result;}
export function evaluateRequest({provider='simulation',region='local',input='',policy=DEFAULT_POLICY}){
 const bytes=new TextEncoder().encode(String(input)).length;
 const reasons=[];
 if(!policy.providers.includes(provider))reasons.push('Provider is not allowlisted');
 if(!policy.regions.includes(region))reasons.push('Region is not allowlisted');
 if(bytes>policy.maxInputBytes)reasons.push('Input exceeds policy size limit');
 if(policy.denyUnknown&&(!provider||!region))reasons.push('Provider and region must be explicit');
 return {allowed:reasons.length===0,reasons,input:redactSensitive(input),inputBytes:bytes};
}
export function createCircuitBreaker({threshold=3,cooldownMs=10_000}={}){let failures=0,openedAt=0;return {get state(){if(openedAt&&Date.now()-openedAt>=cooldownMs){openedAt=0;failures=0;}return openedAt?'open':'closed';},execute:async fn=>{if(openedAt&&Date.now()-openedAt<cooldownMs)throw new Error('Circuit breaker is open');try{const value=await fn();failures=0;return value;}catch(error){if(++failures>=threshold)openedAt=Date.now();throw error;}}};}
