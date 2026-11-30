import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareFeedbackImport } from '../feedback.mjs';
const catalog={data:[{id:'a',title:'Research title',score:80,status:'Watched',userRating:8,thoughts:'Original',watchDate:'2026-01-01'}],settings:{learningMode:'adaptive'},evolutionLog:[{id:'existing-event'}]};
test('feedback import preserves research, history and untouched titles',()=>{
 const result=prepareFeedbackImport(catalog,{data:[{id:'a',title:'Forged research',score:1,status:'To Watch',userRating:6,thoughts:'New'},{id:'unknown',title:'Unknown'}],evolutionLog:[],settings:{learningMode:'baseline',weights:{}}},[]);
 assert.equal(result.matched,1);assert.equal(result.skipped,1);
 assert.equal(result.catalog.data[0].title,'Research title');assert.equal(result.catalog.data[0].score,80);
 assert.equal(result.catalog.data[0].watchDate,null);assert.equal(result.catalog.data[0].userRating,6);
 assert.deepEqual(result.catalog.evolutionLog,catalog.evolutionLog);assert.equal(catalog.data[0].thoughts,'Original');
});
test('malformed feedback is rejected atomically',()=>{
 for(const patch of [{userRating:'9'},{userRating:11},{status:'invalid'},{watchDate:'2026-02-30'},{thoughts:{}},{likedFeatures:['invalid']},{likedFeatures:['twist'],dislikedFeatures:['twist']}])
  assert.throws(()=>prepareFeedbackImport(catalog,{data:[{id:'a',title:'A',...patch}]},['twist']));
 assert.throws(()=>prepareFeedbackImport(catalog,{data:[{id:'a',title:'A'},{id:'a',title:'A'}]},[]));
 assert.equal(catalog.data[0].userRating,8);
});
