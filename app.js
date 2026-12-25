'use strict';
const $ = id => document.getElementById(id);
const sides = ['left','right'];
const fmt = n => n.toLocaleString('en-US');
let report = null;
const demo = {
  left:'order_id,customer_id,amount\nO01,C01,120\nO02,C01,80\nO03,C02,60\nO04,C03,90\nO05,,45',
  right:'customer_id,region\nC01,Mumbai\nC01,Pune\nC02,Delhi\nC04,Surat'
};
function selectOptions(el, names, preferred, optional) {
  const prior = el.value;
  el.replaceChildren();
  if (optional) {
    const op = document.createElement('option'); op.value='';op.textContent='None';el.append(op);
  }
  for (const name of names) { const op=document.createElement('option');op.value=name;op.textContent=name;el.append(op); }
  if (names.includes(prior)) el.value=prior;
  else if (preferred && names.includes(preferred)) el.value=preferred;
}
function updateKeys(side, preferred) {
  const input=$(side+'-text').value;
  if(input.length>5_000_000)throw Error('CSV input is limited to 5 million characters.');
  const table=JoinLens.parseCSV(input);
  selectOptions($(side+'-key'), table.headers, preferred, false);
  selectOptions($(side+'-key2'), table.headers, null, true);
  $(side+'-count').textContent=fmt(table.rows.length)+' rows';
  return table;
}
function invalidate(){report=null;$('results').hidden=true;$('error').textContent='';}
for (const side of sides) {
  $(side+'-text').addEventListener('input',()=>{invalidate();try{updateKeys(side);}catch{ $(side+'-count').textContent='';selectOptions($(side+'-key'),[],null,false);selectOptions($(side+'-key2'),[],null,true);}});
  for (const suffix of ['-key','-key2']) $(side+suffix).addEventListener('change',invalidate);
  $(side+'-file').addEventListener('change', async e=>{
    invalidate();const file=e.target.files[0];if (!file) return;
    if (file.size>5_000_000){$('error').textContent='Use CSV files under 5 MB.';return;}
    try { const content=await file.text();if(e.target.files[0]!==file)return;$(side+'-text').value=content;updateKeys(side,'customer_id');}
    catch(err){$('error').textContent=err.message;}
  });
}
function details() {
  if (!report)return;
  const mode=$('filter').value;
  let rows=report.keys.slice();
  if(mode==='unmatched')rows=rows.filter(r=>!r.left||!r.right);
  if(mode==='risks')rows.sort((a,b)=> (b.extra + (b.left&&b.right?0:b.left+b.right))-(a.extra+(a.left&&a.right?0:a.left+a.right)));
  const body=$('details');body.replaceChildren();
  for(const row of rows.slice(0,100)){
    const tr=document.createElement('tr');
    [row.key.map(x=>JSON.stringify(x)).join(' / '),fmt(row.left),fmt(row.right),fmt(row.inner),fmt(row.extra)].forEach((value,i)=>{
      const td=document.createElement('td');td.textContent=value;if(i===0)td.title=value;
      if(i===4&&row.extra>0)td.className='risk';tr.append(td);
    });body.append(tr);
  }
  $('limit').textContent='Showing '+Math.min(rows.length,100)+' of '+fmt(rows.length)+' nonblank keys. Missing: '+report.missingLeft+' left / '+report.missingRight+' right.';
}
function render() {
  $('matched').textContent=fmt(report.matchedKeys);$('left-only').textContent=fmt(report.leftOnly);$('right-only').textContent=fmt(report.rightOnly);$('extra').textContent=fmt(report.extra);
  $('relationship').textContent=report.relationship.toUpperCase();
  const bars=$('bars');bars.replaceChildren();
  const max=Math.max(1,...Object.values(report.totals));
  for(const [key,value] of Object.entries(report.totals)){
    const row=document.createElement('div');row.className='bar';
    const name=document.createElement('span');name.textContent=key.toUpperCase();
    const track=document.createElement('div');track.className='track';track.setAttribute('aria-hidden','true');
    const fill=document.createElement('div');fill.className='fill';fill.style.width=(value/max*100)+'%';track.append(fill);
    const number=document.createElement('b');number.textContent=fmt(value);row.append(name,track,number);bars.append(row);
  }
  const parts=[];
  if(report.extra)parts.push('A left join creates '+fmt(report.extra)+' extra rows; summing left-side amounts could inflate totals.');
  else parts.push('No matched right-side key multiplies left rows.');
  if(report.leftOnly||report.rightOnly)parts.push('Unmatched rows exist. Check the selected keys and missing values.');
  else parts.push('Every row has a matching key.');
  parts.push('Duplicate key groups: '+report.duplicateLeft+' left / '+report.duplicateRight+' right.');
  $('diagnostic').textContent=parts.join(' ');details();$('results').hidden=false;
}
function run(){
  invalidate();
  try{
    const left=updateKeys('left'),right=updateKeys('right');
    const lk=[$('left-key').value,$('left-key2').value].filter(Boolean),rk=[$('right-key').value,$('right-key2').value].filter(Boolean);
    report=JoinLens.analyze(left,right,lk,rk);render();
  }catch(e){$('error').textContent=e.message;}
}
$('analyze').addEventListener('click',run);
$('filter').addEventListener('change',details);
$('demo').addEventListener('click',()=>{for(const side of sides){$(side+'-file').value='';$(side+'-text').value=demo[side];updateKeys(side,'customer_id');$(side+'-key').value='customer_id';$(side+'-key2').value='';}run();});
$('clear').addEventListener('click',()=>{for(const side of sides){$(side+'-text').value='';$(side+'-file').value='';$(side+'-count').textContent='';selectOptions($(side+'-key'),[],null,false);selectOptions($(side+'-key2'),[],null,true);}invalidate();});
$('export').addEventListener('click',()=>{if(!report)return;const {keys,...summary}=report;const file=new Blob([JSON.stringify(summary,null,2)+'\n'],{type:'application/json'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='join-lens-summary.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
