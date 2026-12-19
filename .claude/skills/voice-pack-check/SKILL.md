---
name: voice-pack-check
description: Check that every RPG dialogue line in index.html is covered by the voice packs in voice/, and that every clip's [start, duration] fits inside its MP3. Use when RPG characters go silent, after editing RPG_SCENES, or after rebuilding a voice pack.
disable-model-invocation: true
---

# voice-pack-check

"Silent lines" in the RPG game usually mean one of two things:

- a line (or a word in it) has no entry in any `voice/pack*.json` timing file, so the app can't play it from the built-in voice and falls back to the system voice (or used to skip the word);
- a clip's `[start, duration]` points past the end of its MP3, so it plays nothing or gets cut off.

This skill finds both.

## Run it

From the repository root (needs `node`, `ffmpeg` and `ffprobe`):

```bash
node .claude/skills/voice-pack-check/scripts/check.js .
```

It takes about 40 seconds and exits with code 1 if it finds any problem.

## What the script does

1. **Extracts every RPG line from `index.html`.** It reads the `RPG_SCENES` array and collects `q`, `qa`, `re`, every `ok` answer and every `bad` answer and its feedback line, plus the closing line "Great talking! Bye bye!". It cleans each line the same way the app does (`normalizeForSpeech` and `vkey`: emoji removed, lowercase, punctuation stripped).
2. **Reads all six packs:** `pack`, `pack2` and `pack3`, each in both formats.
   - Old format (`packN.json`): `{ "text": [start, duration] }`, with times in seconds into `packN.mp3`.
   - Chunked format (`packN-c.json`): `{ "chunks": [[byteOffset, byteLength, seconds], …], "clips": { "text": [start, duration, chunkIndex] } }`, with times relative to the start of that chunk. The chunks are separate MP3 files joined end to end in `packN-c.mp3`.
3. **Checks timings against the real audio.** It measures each MP3 (each chunk, for `-c` packs) by decoding it with ffmpeg; it uses ffprobe only to get the sample rate. It reports any clip where `start < 0`, `duration <= 0`, or `start + duration` is past the end. `format=duration` from ffprobe is not used for length, because for MP3 it is a bitrate estimate that can be off by about 0.1 s.
   - If a host adds bytes to the ID3 tag at the start of a `-c.mp3` file (the project-files folder adds C2PA metadata), the script corrects the offsets the same way the app does: `shift = fileSize - sum(byteLength)`, chunk 0 starts at byte 0, and chunk i starts at `byteOffset + shift`.
4. **Checks coverage** against whichever format `index.html` loads: chunked if the page fetches `'-c.json'`, otherwise the old format. Each line must either match a whole clip, or be fully stitched from word or phrase clips (longest phrase first, up to 12 words). Any word with no clip is reported along with the line and scene it appears in. Since the 2026-12-19 fix, the app plays such lines with the system voice instead of dropping the word.

## Reading the report

- `checked packN….json: N entries`: the pack was read.
- `RPG lines: X (whole clip A, stitched from words B, with missing words C)`
- `words to record: …`: the words to add to a pack to bring those lines back to the built-in voice.
- `runs past the end`: a timing entry is wrong. The pack needs to be rebuilt, or the JSON doesn't match its MP3.
- `does not decode`: a chunk's bytes are not a valid MP3. Check the chunk table and the ID3 shift.
- `All good.` means no problems were found.

## Notes

- RPG scenes that users import from textbook photos are saved in their browser and cloud data, not in `index.html`, so this check doesn't cover them.
- After rebuilding a `-c` pack, run the check again and also confirm in a browser that one clip from each pack sounds right.
- The app's project copy is `app/speed-english.html` in the project files. This repository's `index.html` is the deployed copy on GitHub Pages, so keep the two the same.
