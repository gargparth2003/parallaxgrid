import { performance } from 'node:perf_hooks';
import { executeWorkflow } from '../src/engine.js';
import { TEMPLATES } from '../src/templates.js';
const sample=100, values=[];const workflow=TEMPLATES[0];
for(let i=0;i<sample;i++){const start=performance.now();await executeWorkflow(workflow,`benchmark request ${i}`);values.push(performance.now()-start);}
values.sort((a,b)=>a-b);const total=values.reduce((a,b)=>a+b,0);
console.log(JSON.stringify({environment:`Node ${process.version} · ${process.platform}/${process.arch}`,provider:'deterministic local simulation',sampleSize:sample,latencyMs:{p50:+values[Math.floor(sample*.5)].toFixed(3),p95:+values[Math.floor(sample*.95)].toFixed(3),mean:+(total/sample).toFixed(3)},throughputPerSecond:+(sample/(total/1000)).toFixed(2),note:'In-process workflow latency only; excludes network, browser rendering and real provider inference.'},null,2));
