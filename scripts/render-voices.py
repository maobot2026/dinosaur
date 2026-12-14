"""Render the game script, never player data. See README for prerequisites."""

import asyncio
import hashlib
import json
from pathlib import Path
import subprocess

import edge_tts
import miniaudio


CACHE = Path("node_modules/.cache/dino-voices")
DEST = Path("public/voices")
VOICES = {"guide": ("zh-CN-XiaoxiaoNeural", "-7%"), "dad": ("zh-CN-YunxiNeural", "-7%")}


def clips(audio, marks, lines):
    if [m["text"].strip() for m in marks] != list(lines.values()):
        raise ValueError("Unexpected sentence boundaries: " + str([m["text"] for m in marks]))
    # SentenceBoundary includes the pause after a sentence. Locate the quiet
    # gap in the decoded MP3 to leave short, even pauses when rearranging it.
    pcm = miniaudio.decode(audio, sample_rate=24000, nchannels=1).samples
    peaks = [max(map(abs, pcm[i:i + 240])) for i in range(0, len(pcm), 240)]
    cuts = [0]
    for mark in marks[1:]:
        at = round(mark["offset"] / 100000) - 18
        if max(peaks[at-3:at+3]) > 200:
            raise ValueError(f"No silence between sentences at {at / 100}s")
        cuts.append(at)
    cuts.append(len(peaks))
    ranges = {}
    for key, start, end in zip(lines, cuts, cuts[1:]):
        while start < end and peaks[start] < 70:
            start += 1
        while end > start and peaks[end-1] < 70:
            end -= 1
        if end - start < 35:
            raise ValueError(f"Short clip {key}")
        lo = max(0, start-6)
        hi = min(len(peaks)-1, end+10)
        ranges[key] = [lo * 10, (hi-lo) * 10]
    return ranges


async def render(role, lines, limit):
    voice, rate = VOICES[role]
    text = " ".join(lines.values())
    key = hashlib.sha256((voice + rate + text).encode()).hexdigest()[:16]
    meta = CACHE / (key + ".json")
    mp3 = CACHE / (key + ".mp3")
    async with limit:
        for attempt in range(4):
            try:
                if meta.exists() and mp3.exists():
                    audio = mp3.read_bytes()
                    marks = json.loads(meta.read_text())
                else:
                    audio = bytearray()
                    marks = []
                    tts = edge_tts.Communicate(
                        text, voice, rate=rate, boundary="SentenceBoundary",
                        connect_timeout=12, receive_timeout=55,
                    )
                    async for event in tts.stream():
                        if event["type"] == "audio":
                            audio.extend(event["data"])
                        elif event["type"] == "SentenceBoundary":
                            marks.append(event)
                ranges = clips(bytes(audio), marks, lines)
                if not meta.exists():
                    mp3.write_bytes(audio)
                    meta.write_text(json.dumps(marks, ensure_ascii=False))
                name = role + "-" + hashlib.sha256(audio).hexdigest()[:12] + ".mp3"
                return name, audio, ranges
            except Exception as exc:
                print(next(iter(lines)), str(exc)[:250], flush=True)
                if isinstance(exc, ValueError) or attempt == 3:
                    raise
                await asyncio.sleep(2 ** (attempt + 1))


async def main():
    script = json.loads(subprocess.check_output(["node", "--import", "tsx", "scripts/voice-lines.ts"]))
    CACHE.mkdir(parents=True, exist_ok=True)
    limit = asyncio.Semaphore(3)
    jobs = [render(role, lines, limit) for role, lines in script]
    print(f"Rendering {len(jobs)} packs", flush=True)
    packs = await asyncio.gather(*jobs, return_exceptions=True)
    failed = [e for e in packs if isinstance(e, Exception)]
    if failed:
        raise RuntimeError(f"{len(failed)} packs failed, regenerate after correcting errors") from failed[0]
    DEST.mkdir(parents=True, exist_ok=True)
    files, cues = [], {}
    for name, audio, ranges in packs:
        (DEST / name).write_bytes(audio)
        for key, interval in ranges.items():
            if key in cues:
                raise ValueError(f"Duplicate key {key}")
            cues[key] = [len(files), *interval]
        files.append(name)
    Path("src/voicePack.json").write_text(
        json.dumps(dict(files=files, cues=cues), ensure_ascii=False, separators=(",", ":")) + "\n"
    )
    print(f"Saved {len(cues)} clips in {len(files)} packs")


if __name__ == "__main__":
    asyncio.run(main())
