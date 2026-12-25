/* Join Lens: local, deterministic CSV join analysis. */
(function (factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.JoinLens = api;
})(function () {
  'use strict';
  function parseCSV(source) {
    const text = String(source).replace(/^\uFEFF/, '');
    const records = [];
    let row = [], field = '', state = 'start', pending = false;
    const finishField = () => { row.push(field); field = ''; state = 'start'; };
    const finishRow = () => { finishField(); records.push(row); row = []; pending = false; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      pending = true;
      if (state === 'quoted') {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else state = 'closed';
        } else field += c;
      } else if (c === ',' || c === '\r' || c === '\n') {
        if (c === ',') finishField();
        else { if (c === '\r' && text[i + 1] === '\n') i++; finishRow(); }
      } else if (state === 'closed') throw Error('Unexpected character after closing quote, record ' + (records.length + 1));
      else if (c === '"') {
        if (state !== 'start') throw Error('Quote inside an unquoted field, record ' + (records.length + 1));
        state = 'quoted';
      } else { field += c; state = 'plain'; }
    }
    if (state === 'quoted') throw Error('Unterminated quoted field.');
    if (pending) finishRow();
    if (!records.length) throw Error('CSV is empty.');
    const headers = records.shift();
    if (headers.some(h => !h.trim()) || new Set(headers).size !== headers.length)
      throw Error('Column names must be nonblank and unique.');
    const bad = records.findIndex(r => r.length !== headers.length);
    if (bad !== -1) throw Error('Record ' + (bad + 2) + ' does not have ' + headers.length + ' fields.');
    return {headers, rows: records};
  }
  function analyze(left, right, leftKeys, rightKeys) {
    if (!leftKeys.length || leftKeys.length !== rightKeys.length) throw Error('Choose the same number of keys on both sides.');
    function group(table, keys) {
      const indices = keys.map(k => table.headers.indexOf(k));
      if (indices.some(i => i < 0) || new Set(indices).size !== indices.length) throw Error('Select valid, distinct key columns.');
      const counts = new Map(); let missing = 0;
      for (const row of table.rows) {
        const values = indices.map(i => row[i]);
        if (values.some(v => !v.trim())) { missing++; continue; }
        const key = JSON.stringify(values);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      return {counts, missing};
    }
    const l = group(left, leftKeys), r = group(right, rightKeys);
    let inner = 0, leftOnly = l.missing, rightOnly = r.missing, matchedKeys = 0, extra = 0;
    const rows = [];
    for (const key of new Set([...l.counts.keys(), ...r.counts.keys()])) {
      const a = l.counts.get(key) || 0, b = r.counts.get(key) || 0;
      const matches = a * b;
      inner += matches;
      if (!b) leftOnly += a;
      if (!a) rightOnly += b;
      if (a && b) { matchedKeys++; extra += a * (b - 1); }
      rows.push({key: JSON.parse(key), left: a, right: b, inner: matches, extra: a * Math.max(b - 1, 0)});
    }
    const dupL = [...l.counts.values()].filter(c => c > 1).length;
    const dupR = [...r.counts.values()].filter(c => c > 1).length;
    return {leftRows:left.rows.length,rightRows:right.rows.length,missingLeft:l.missing,missingRight:r.missing,
      duplicateLeft:dupL,duplicateRight:dupR,relationship:(dupL?'many':'one')+'-to-'+(dupR?'many':'one'),
      matchedKeys,leftOnly,rightOnly,extra,totals:{inner,left:inner+leftOnly,right:inner+rightOnly,full:inner+leftOnly+rightOnly},keys:rows};
  }
  return {parseCSV, analyze};
});
