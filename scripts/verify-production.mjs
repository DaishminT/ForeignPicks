import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const base = new URL(process.env.FP_PRODUCTION_URL || 'https://daishmint.github.io/ForeignPicks/');
const queue = ['index.html'], seen = new Set(), results=[];
while(queue.length){
 const file=queue.shift();if(seen.has(file))continue;seen.add(file);
 const local=await readFile(new URL('../'+file,import.meta.url));
 const url=new URL(file,base);url.searchParams.set('verify',process.env.GITHUB_SHA||String(Date.now()));
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`${file}: HTTP ${response.status}`);
 const deployed=Buffer.from(await response.arrayBuffer());
 if(!local.equals(deployed))throw Error(`${file}: production bytes differ from checkout`);
 const hash=createHash('sha256').update(deployed).digest('hex');results.push({file,sha256:hash});
 // Follow actual versioned module references, including lazy imports.
 for(const match of local.toString().matchAll(/["']\.\/([\w.-]+\.(?:m?js))(\?[^"']*)?["']/g)){
  queue.push(match[1]);
  const asset=await fetch(new URL(match[1]+(match[2]||''),base),{signal:AbortSignal.timeout(20000)});
  const expected=await readFile(new URL('../'+match[1],import.meta.url));
  if(!asset.ok||!expected.equals(Buffer.from(await asset.arrayBuffer())))throw Error(`Versioned asset mismatch: ${match[1]}${match[2]||''}`);
 }
}
console.log(JSON.stringify({verified_at:new Date().toISOString(),base:base.href,assets:results},null,2));
