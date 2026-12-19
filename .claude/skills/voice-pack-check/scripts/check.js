#!/usr/bin/env node
// voice-pack-check: RPG lines vs voice packs. Usage: node check.js [repoRoot]
// Needs ffprobe on PATH. Exit code 1 if anything is missing or out of range.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// --- same normalisation as the app (normalizeForSpeech + vkey) ---
const norm = t => String(t).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
  .replace(/\b[A-Z]{2,}(?:\s+[A-Z]{2,})*\b/g, m => m.toLowerCase()).replace(/\s+/g, ' ').trim();
const vkey = t => String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// --- 1. RPG lines from index.html ---
const start = html.indexOf('var RPG_SCENES = [');
if (start < 0) { console.error('RPG_SCENES not found in index.html'); process.exit(2); }
let depth = 0, end = -1, q = null;
for (let i = html.indexOf('[', start); i < html.length; i++) {
  const c = html[i];
  if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
  if (c === '"' || c === "'" || c === '`') q = c;
  else if (c === '[') depth++;
  else if (c === ']' && --depth === 0) { end = i + 1; break; }
}
const SCENES = new Function('return ' + html.slice(html.indexOf('[', start), end))();
const lines = new Map(); // text -> where
const add = (t, where) => { if (t && !lines.has(t)) lines.set(t, where); };
SCENES.forEach(s => s.rounds.forEach((r, i) => {
  const w = s.id + ' #' + (i + 1);
  add(r.q, w + ' q'); add(r.qa, w + ' qa'); add(r.re, w + ' re');
  (r.ok || []).forEach(t => add(t, w + ' ok'));
  (r.bad || []).forEach(b => b.forEach((t, k) => add(t, w + (k === 2 ? ' feedback' : ' bad'))));
}));
add('Great talking! Bye bye!', 'scene end');

// --- 2. packs: check timings against the real MP3 length ---
const vdir = path.join(root, 'voice'), problems = [];
// Real length by decoding (ffprobe's format=duration is only a bitrate estimate for MP3 and can be off by ~0.1 s)
const dur = f => {
  const sr = parseInt(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', f]).toString());
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-'], { maxBuffer: 1 << 30 });
  return pcm.length / 2 / sr;
};
const maps = { old: {}, chunked: {} };
const names = fs.readdirSync(vdir).filter(f => /^pack\d*(-c)?\.json$/.test(f)).sort();
for (const jf of names) {
  const mp3 = path.join(vdir, jf.replace(/\.json$/, '.mp3')), j = JSON.parse(fs.readFileSync(path.join(vdir, jf), 'utf8'));
  if (!fs.existsSync(mp3)) { problems.push(`${jf}: MP3 file missing`); continue; }
  let n = 0;
  if (j.chunks) { // -c format: {chunks:[[byteOff,byteLen,sec]], clips:{text:[start,dur,chunk]}}
    const buf = fs.readFileSync(mp3), total = j.chunks.reduce((a, c) => a + c[1], 0), sh = buf.length - total;
    if (sh < 0) problems.push(`${jf}: MP3 is ${-sh} bytes shorter than the chunk table`);
    const real = j.chunks.map((c, i) => {
      const tmp = path.join(require('os').tmpdir(), `vpc-${process.pid}-${i}.mp3`);
      fs.writeFileSync(tmp, buf.subarray(i ? c[0] + sh : 0, c[0] + sh + c[1]));
      try { return dur(tmp); } catch (e) { return NaN; } finally { fs.unlinkSync(tmp); }
    });
    real.forEach((d, i) => { if (!(d > 0)) problems.push(`${jf}: chunk ${i} does not decode`); });
    for (const [k, v] of Object.entries(j.clips)) {
      n++; const d = real[v[2]];
      if (v[2] >= j.chunks.length) problems.push(`${jf}: "${k}" points to chunk ${v[2]}, which does not exist`);
      else if (v[0] < 0 || v[1] <= 0 || v[0] + v[1] > d + 0.05) problems.push(`${jf}: "${k}" [${v[0]}, ${v[1]}] runs past the end of chunk ${v[2]} (${d}s)`);
      const key = vkey(k); if (key && !maps.chunked[key]) maps.chunked[key] = jf;
    }
  } else { // old format: {text:[start,dur]}
    const d = dur(mp3);
    for (const [k, v] of Object.entries(j)) {
      n++; if (v[0] < 0 || v[1] <= 0 || v[0] + v[1] > d + 0.05) problems.push(`${jf}: "${k}" [${v[0]}, ${v[1]}] runs past the end of the MP3 (${d}s)`);
      const key = vkey(k); if (key && !maps.old[key]) maps.old[key] = jf;
    }
  }
  console.log(`checked ${jf}: ${n} entries`);
}
const used = /'-c\.json'/.test(html) ? 'chunked' : 'old';
const m = maps[used];
if (!Object.keys(m).length) problems.push(`index.html loads the ${used} packs, but none were found in voice/`);

// --- 3. every RPG line must be fully covered (whole line, or every word via phrases) ---
const missingWords = new Map(); let whole = 0, pieces = 0, gaps = 0;
for (const [t, where] of lines) {
  const k = vkey(norm(t)); if (!k) continue;
  if (m[k]) { whole++; continue; }
  const w = k.split(' '), miss = []; let i = 0;
  while (i < w.length) {
    let L = Math.min(12, w.length - i);
    for (; L >= 1; L--) if (m[w.slice(i, i + L).join(' ')]) break;
    if (L >= 1) i += L; else { miss.push(w[i]); i++; }
  }
  if (miss.length) { gaps++; problems.push(`not in any pack: ${JSON.stringify(miss)} in "${t}" (${where}) → this line falls back to the system voice`); miss.forEach(x => missingWords.set(x, (missingWords.get(x) || 0) + 1)); }
  else pieces++;
}
console.log(`\nindex.html uses the ${used} packs. RPG lines: ${lines.size} (whole clip ${whole}, stitched from words ${pieces}, with missing words ${gaps})`);
if (missingWords.size) console.log('words to record: ' + [...missingWords.keys()].join(', '));
console.log(problems.length ? `\n${problems.length} problem(s):\n- ` + problems.join('\n- ') : '\nAll good.');
process.exit(problems.length ? 1 : 0);
