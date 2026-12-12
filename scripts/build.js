import { cp, mkdir, rm } from 'node:fs/promises';
await rm('dist',{recursive:true,force:true}); await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
for(const file of ['engine.js','policy.js','providers.js','templates.js']) await cp(`src/${file}`,`dist/${file}`);
console.log('Static demo built in dist/');
