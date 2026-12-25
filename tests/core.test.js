const test=require('node:test'),assert=require('node:assert/strict');
const {parseCSV,analyze}=require('../core.js');
const table=(values)=>({headers:['key'],rows:values.map(v=>[v])});
test('CSV quoted newlines, commas, escaped quotes and BOM',()=>{
 assert.deepEqual(parseCSV('\uFEFFid,note\r\n001,"hello, ""world""\nnext"\r\n'),{headers:['id','note'],rows:[['001','hello, "world"\nnext']]});
});
test('CSV rejects malformed input',()=>{
 for(const sample of ['','x,x\n1,2','x,\n1,2','a,b\n1','x\n"bad','x\n"ok"x','x\nab"c'])assert.throws(()=>parseCSV(sample));
});
test('CSV keeps empty trailing fields',()=>assert.deepEqual(parseCSV('a,b\n1,\n'),{headers:['a','b'],rows:[['1','']]}));
test('sample forecast, orphans, expansions',()=>{
 const r=analyze(table(['C01','C01','C02','C03','']),table(['C01','C01','C02','C04']),['key'],['key']);
 assert.deepEqual(r.totals,{inner:5,left:7,right:6,full:8});assert.equal(r.extra,2);assert.equal(r.leftOnly,2);assert.equal(r.rightOnly,1);
 assert.equal(r.relationship,'many-to-many'); assert.equal(r.matchedKeys,2);
});
test('exact keys and SQL-like nulls',()=>{
 const r=analyze(table(['001','A',' ','']),table(['1','a',' ','']),['key'],['key']);
 assert.deepEqual(r.totals,{inner:0,left:4,right:4,full:8});assert.equal(r.missingLeft,2);assert.equal(r.missingRight,2);
});
test('composite keys use safe serialization and validate columns',()=>{
 const left={headers:['a','b'],rows:[['a,b','c'],['a','b,c']]},right={headers:['x','y'],rows:[['a','b,c']]};
 assert.equal(analyze(left,right,['a','b'],['x','y']).totals.inner,1);
 assert.throws(()=>analyze(left,right,['a'],['x','y']));
 assert.throws(()=>analyze(left,right,['a','a'],['x','y']));
});
test('frequency calculation agrees with brute force over 300 deterministic examples',()=>{
 let seed=9;function rng(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n;}
 const keys=['a','b','c','','A','001','1'];
 for(let trial=0;trial<300;trial++){
  const l=Array.from({length:rng(12)},()=>keys[rng(keys.length)]),r=Array.from({length:rng(12)},()=>keys[rng(keys.length)]);
  const inner=l.reduce((sum,a)=>sum+r.filter(b=>a!==''&&a===b).length,0);
  const lo=l.filter(a=>!a||!r.includes(a)).length,ro=r.filter(a=>!a||!l.includes(a)).length;
  const actual=analyze(table(l),table(r),['key'],['key']);
  assert.deepEqual(actual.totals,{inner,left:inner+lo,right:inner+ro,full:inner+lo+ro});
  assert.equal(actual.extra,actual.totals.left-l.length);
 }
});
