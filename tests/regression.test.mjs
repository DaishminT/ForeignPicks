import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

function runAppTest(source){
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{id,value:['discoverType','collectionType','rankType'].includes(id)?'All':'',innerHTML:'',textContent:'',classList:{toggle(){},add(){},remove(){}},querySelectorAll(){return[]},addEventListener(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false},click(){},after(){}});return nodes.get(id)};
 const document={getElementById:node,querySelectorAll:()=>[],querySelector:s=>s==='#detail'?node('detail'):null,hidden:false,activeElement:null};
 const sample={id:"test-a",title:"Fixture A",year:2024,country:"Japan",type:"Film",origin:"Discovery",status:"To Watch",psych:8,twist:8,dark:9,score:84,userRating:null,thoughts:"",likedFeatures:[],dislikedFeatures:[]};
 const window={FPCloudBoot:{catalog:{version:"1.7",data:[sample],settings:{learningMode:"adaptive"},evolutionLog:[]}},FPCloud:{queueSave(){}}};
 const assertions=[];function check(v,n){if(!v)throw Error("FAIL "+n);assertions.push(n)}
 const URLStub=class {constructor(x){if(!String(x).startsWith('https://')&&!String(x).startsWith('http://'))throw Error('invalid');this.href=x;this.protocol=x.split(':')[0]+':'}};
 new Function("document","window","localStorage","crypto","URL",source)(document,window,{getItem(){return null},setItem(){}},{randomUUID:()=> "00000000-0000-4000-8000-000000000001"},URLStub);
 check(window.FPApp.getState().data.length===1,"full app boots with synthetic DOM");
 window.FPApp.recordJointWatch("test-a",9,"Loved the twists","2026-11-28");
 check(window.FPApp.getState().data[0].userRating===9&&window.FPApp.getModel().rated===1,"joint verdict updates own rating");
 check(Object.values(window.FPApp.getModel().weights).every(weight=>weight===1/3),"one rating does not change core weights");
 let before=window.FPApp.getState().evolutionLog.length;
 window.FPApp.replaceResearch([{...sample,title:"Fixture A updated"},{...sample,id:"test-b",title:"Fixture B",psych:null,twist:null,dark:null,score:null}], [{title_id:"test-b",metadata_status:"sourced",metadata:{creator:"Fixture director",provisional_intensity:{psych:8,twist:7,dark:8}},synopsis:"Fixture synopsis",sources:[],checked_at:"2026-11-28"}]);
 const records=window.FPApp.getState().data;check(records.length===2&&records[0].title==="Fixture A updated","live new title and updated existing title");
 check(records[0].userRating===9&&records[0].thoughts==="Loved the twists"&&records[0].status==="Watched","research refresh preserves personal feedback");
 check(window.FPApp.getState().evolutionLog.length===before,"research refresh preserves Cortex history");
 check(records[1].synopsis==="Fixture synopsis"&&records[1].creator==="Fixture director","enrichment rendered in catalog");
 records[1].provisionalIntensity={psych:9,twist:10,dark:8};
 check(window.FPApp.getModel().dimRated===1,"provisional scores excluded from core learning");
 window.FPApp.applyEnrichment("test-b",{title_id:"test-b",metadata_status:"sourced",metadata:{creator:"Corrected director"},synopsis:"Corrected synopsis",sources:[],checked_at:"2026-11-30"});
 check(records[1].provisionalIntensity?.twist===10&&!records[1].enrichmentIntensity,"metadata refresh preserves the catalog estimate and clears the old enrichment estimate");
 check(records[1].synopsis==="Corrected synopsis"&&records[1].creator==="Corrected director","newer cache values replace earlier cache values");
 window.FPApp.applyEnrichment("test-b",{title_id:"test-b",metadata_status:"sourced",metadata:{creator:"Stale director"},synopsis:"Stale synopsis",sources:[],checked_at:"2026-11-29"});
 check(records[1].synopsis==="Corrected synopsis","stale cache response ignored");
 node("modeBaseline").onclick();check(window.FPApp.getModel().mode==="baseline","baseline reset works");
 check(window.FPApp.getState().data[0].userRating===9,"baseline reset preserves verdict");
 return assertions;
}
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
test('JavaScript syntax',()=>{for(const f of ['app.js','cloud.mjs','metadata.mjs','collab.mjs','together.mjs','title_import.mjs'])execFileSync(process.execPath,['--check',new URL(f,root).pathname]);});
test('full app synthetic DOM runtime',()=>{assert.equal(runAppTest(read('app.js')).length,13)});
test('research signature and strict run ledger',()=>{const c=read('cloud.mjs');const part=c.slice(c.indexOf('const canonical='),c.indexOf('async function readRunSummary'));const {researchSignature,runSummary}=new Function(part+'return {researchSignature,runSummary}')();const s={titles:[{id:'a',title:'x'}],reviews:[{id:'r',display_value:'80%'}],footprints:[],enrichment:[{title_id:'a',synopsis:'one'}]};const copy=()=>JSON.parse(JSON.stringify(s));let v=copy();v.reviews[0].display_value='81%';assert.notEqual(researchSignature(s),researchSignature(v));v=copy();v.enrichment[0].synopsis='two';assert.notEqual(researchSignature(s),researchSignature(v));v=copy();v.titles[0]={title:'x',id:'a'};assert.equal(researchSignature(s),researchSignature(v));assert.match(runSummary([]),/No verified/);assert.match(runSummary([{research_status:'synced',highlights:{inserted:3}}]),/No verified/);assert.match(runSummary([{research_status:'synced',run_at:'2026-11-28T05:00:00Z',external_run_id:'test',highlights:{readback_verified:true,mode:'nightly',inserted:0,updated:0,skipped:0}}]),/0 new discoveries/);});
test('rating order and independent platform counting',()=>{const a=read('app.js');const part=a.slice(a.indexOf('const ratingOrder='),a.indexOf('function ratingPills'));const api=new Function('safeUrl',part+'return {richRatings,platformCount,thirdPlatformRating}')(s=>s.startsWith('https://')?s:'#');const fixture={ratingsRich:['IMDb','Rotten Tomatoes audience','Letterboxd','Rotten Tomatoes critics','IMDb'].map((name,i)=>({name,value:String(i),url:'https://example.com',verified_at:'2026-11-28'}))};assert.deepEqual(api.richRatings(fixture).map(x=>x.name),['Letterboxd','Rotten Tomatoes critics','Rotten Tomatoes audience','IMDb']);assert.equal(api.platformCount(fixture),3);assert.equal(api.thirdPlatformRating(fixture),'0');});

test('availability requires dated regional evidence and labels historical claims',()=>{const a=read('app.js');const part=a.slice(a.indexOf('function availabilityPanel'),a.indexOf('function reviewValue'));const panel=new Function('esc','safeUrl',part+'return availabilityPanel')(String,s=>String(s||'').startsWith('https://')?s:'#');assert.match(panel({availability:'Canada: Netflix'}),/Historical note/);assert.match(panel({availability_evidence:{region:'CA',checked_on:'2026-11-30',source_url:'https://example.com/ca',summary:'Reported listing',status:'Aggregator report'}}),/checked 2026-11-30/);assert.match(panel({availability_evidence:{region:'US',checked_on:'2026-11-30',source_url:'https://example.com/us'}}),/not verified/);});
