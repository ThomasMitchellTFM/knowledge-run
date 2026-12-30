#!/usr/bin/env python3
"""Make an offline Knowledge Run voice pack from an exported voice script."""

import argparse
import base64
import getpass
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import sys

MODEL = "eleven_multilingual_v2"
AUDIO_FORMAT = "mp3_44100_128"
PACK_LIMIT = 100 * 1024 * 1024


def synthesize(text, voice, key):
    # Never forward the key to a URL from the input file or follow redirects.
    conn = http.client.HTTPSConnection("api.elevenlabs.io", timeout=60)
    try:
        conn.request(
            "POST",
            f"/v1/text-to-speech/{voice}?output_format={AUDIO_FORMAT}",
            json.dumps({"text": text, "model_id": MODEL}).encode("utf-8"),
            {"Content-Type": "application/json", "Accept": "audio/mpeg", "xi-api-key": key},
        )
        response = conn.getresponse()
        if response.status != 200:
            hint = {
                401: "Check your API key, permissions and available credits.",
                403: "Check access to Text to Speech and the selected voice.",
                404: "Check the voice ID.",
                429: "Wait a moment and retry.",
            }.get(response.status, "Check your ElevenLabs account and the selected voice.")
            raise ValueError(f"ElevenLabs returned HTTP {response.status}. {hint}")
        audio = response.read()
        if not audio or not response.getheader("Content-Type", "").startswith("audio/"):
            raise ValueError("Expected an audio response from ElevenLabs.")
        return audio
    finally:
        conn.close()


def read_script(path):
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(data, dict) or data.get("format") != "kr-script-v1":
        raise ValueError("Select a voice script exported by Knowledge Run.")
    lines = data.get("lines")
    if not isinstance(lines, list) or not lines or not all(
        isinstance(line, str) and line.strip() and len(line) <= 10000 for line in lines
    ):
        raise ValueError("Expected nonempty narration lines up to 10,000 characters each.")
    if not isinstance(data.get("tsv"), str) or not isinstance(data.get("settings"), dict):
        raise ValueError("Missing questions or reading settings. Export a new script.")
    return data, list(dict.fromkeys(lines))


def make_pack(path, voice, dry_run=False):
    script, lines = read_script(path)
    output = path.with_name(path.stem.removesuffix(".kr-script") + ".kr-voice.json")
    if output.exists() and not dry_run:
        raise ValueError(f"{output} exists. Rename it first to keep both packs.")

    if not voice and not dry_run:
        voice = input("ElevenLabs voice ID (from My Voices): ").strip()
    if voice and not re.fullmatch(r"[a-zA-Z0-9_-]+", voice):
        raise ValueError("Enter the voice ID, without a URL or spaces.")
    if not voice and not dry_run:
        raise ValueError("A voice ID is required.")

    cache = path.parent / ".kr-clips"
    files = {}
    for line in lines:
        identity = json.dumps([MODEL, AUDIO_FORMAT, voice, line]).encode()
        files[line] = cache / (hashlib.sha256(identity).hexdigest() + ".mp3")
    pending = [line for line in lines if not files[line].is_file()]
    print(f"{len(lines)} unique lines. {len(pending)} new clips, {sum(map(len, pending))} characters.")
    if dry_run:
        print("Dry run complete. No requests made.")
        return

    if pending:
        print("Only the new lines will be sent to ElevenLabs. This uses subscription credits.")
        if input("Generate audio? [y/N] ").strip().lower() not in ("y", "yes"):
            print("Cancelled.")
            return
        key = os.environ.get("ELEVENLABS_API_KEY")
        if not key:
            if not sys.stdin.isatty():
                raise ValueError("Use an interactive terminal for the hidden API key prompt.")
            key = getpass.getpass("ElevenLabs API key: ")
        if not key or not key.isascii() or not key.isprintable():
            raise ValueError("Enter a valid ElevenLabs API key.")
        cache.mkdir(mode=0o700, exist_ok=True)
        for index, line in enumerate(pending, 1):
            print(f"Recording {index}/{len(pending)}", flush=True)
            audio = synthesize(line, voice, key)
            # Save successful calls as we go so interrupted runs can resume.
            target = files[line]
            temp = target.with_suffix(".part")
            temp.write_bytes(audio)
            temp.replace(target)

    if sum(file.stat().st_size for file in files.values()) * 4 / 3 > PACK_LIMIT:
        raise ValueError("Pack exceeds 100 MB. Export smaller banks and reuse the cached clips.")
    pack = {
        "format": "kr-voice-v1",
        "tsv": script["tsv"],
        "settings": script["settings"],
        "clips": {
            line: base64.b64encode(file.read_bytes()).decode("ascii")
            for line, file in files.items()
        },
    }
    content = json.dumps(pack).encode()
    if len(content) > PACK_LIMIT:
        raise ValueError("Pack exceeds 100 MB. Export smaller banks and reuse the cached clips.")
    with output.open("xb") as stream:
        stream.write(content)
    print(f"Open {output} in Questions & settings → Open voice pack.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", type=Path, help="The exported .kr-script.json file")
    parser.add_argument("--voice-id", help="ElevenLabs voice ID (prompted if omitted)")
    parser.add_argument("--dry-run", action="store_true", help="Count lines without using the API")
    args = parser.parse_args()
    try:
        make_pack(args.script, args.voice_id, args.dry_run)
    except (ValueError, OSError, http.client.HTTPException, EOFError) as error:
        sys.exit(f"Could not create pack. {error}")


if __name__ == "__main__":
    main()
