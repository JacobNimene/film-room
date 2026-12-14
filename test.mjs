import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { clipRange, tagCsv } from './model.mjs';

test('clip range accepts valid bounds and rejects reversed, empty and out-of-bounds ranges', () => {
  assert.deepEqual(clipRange(0,3,3), {start:0,end:3});
  for (const args of [[-1,1,3],[3,1,3],[0,4,3],[1,1,3],[NaN,1,3],[0,1,Infinity]])
    assert.throws(() => clipRange(...args), RangeError);
});
test('CSV quotes multiline labels and prevents formula interpretation', () => {
  const csv = tagCsv([{time: 1.5, label:'Shot, "left"\nwing'}, {time:2,label:' =1+1'}]);
  assert.equal(csv, 'seconds,label\r\n1.500,"Shot, ""left""\nwing"\r\n2.000,"\' =1+1"\r\n');
});
test('static app blocks network requests, allows local media, and references only bundled resources', async () => {
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/media-src blob:/);
  assert.doesNotMatch(html,/https?:\/\//);
  const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(references, ['app.mjs','style.css']);
  await Promise.all(references.map(file => readFile(new URL(file, import.meta.url))));
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length, new Set(ids).size);
});
