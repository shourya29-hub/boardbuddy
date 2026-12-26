"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../model.js");
const exams = [{id:"a", name:"Physics", date:"2027-01-10"}, {id:"b", name:"Maths", date:"2026-12-10"}, {id:"c", name:"English", date:"2027-01-01"}];
const topics = [{id:"t1", subject:"Maths", name:"Vectors", done:true},{id:"t2",subject:"Maths",name:"Matrices",done:false},{id:"t3",subject:"Physics",name:"Optics",done:true}];
test("calendar countdown uses days, not elapsed hours", () => {
  assert.equal(M.countdown("2024-03-01", "2024-02-28"),2);
  assert.equal(M.countdown("2027-01-01", "2027-01-01"),0);
  assert.equal(M.countdown("2027-01-01", "2027-01-02"),-1);
  assert.throws(()=>M.countdown("2026-02-30","2026-02-01"),/Invalid/);
});
test("upcoming exams sort before completed dates", () => assert.deepEqual(M.sortedExams({exams},"2026-12-25").map(e=>e.id),["c","a","b"]));
test("progress rounds and handles empty planner", () => {
  assert.equal(M.metrics({exams,topics},"2026-12-25").percent,67);
  assert.equal(M.metrics({exams,topics},"2026-12-25").next.id,"c");
  assert.equal(M.metrics(M.empty()).percent,0);
  assert.equal(M.metrics(M.empty()).next,null);
});
test("topic grouping respects pending and completed filters",()=>{
  assert.deepEqual(M.groupTopics({topics},"pending").map(([s,t])=>[s,t.map(x=>x.id)]),[["Maths",["t2"]]]);
  assert.equal(M.groupTopics({topics},"done").length,2);
});
test("backup accepts valid data and rejects malformed or duplicate records", ()=>{
  const state = M.validate({version:1,exams,topics});
  assert.deepEqual(state,{version:1,exams,topics});
  assert.throws(()=>M.validate({version:2,exams,topics}));
  assert.throws(()=>M.validate({version:1,exams:[exams[0],exams[0]],topics}),/Duplicate/);
  assert.throws(()=>M.topic({...topics[0],done:"true"}), /Invalid/);
  assert.throws(()=>M.exam({...exams[0],name:"   "}),/Invalid/);
});
test("edits are immutable and keep checklist state",()=>{
  const changed = M.replaceById(topics,{...topics[1],done:true});
  assert.equal(topics[1].done,false);assert.equal(changed[1].done,true);
  assert.equal(M.replaceById(topics,{id:"new"}).length,4);
});
