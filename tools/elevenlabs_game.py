"""Run Knowledge Run with private, in-game ElevenLabs narration preparation."""

import argparse
import getpass
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import sys
from threading import Lock

from elevenlabs_pack import account_voices, clip_path, synthesize

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".kr-clips"
recording = Lock()


class Game(BaseHTTPRequestHandler):
    def reply(self, body, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/" or self.headers.get("Host") != self.server.host:
            return self.send_error(404)
        html = (ROOT / "index.html").read_bytes()
        self.reply(html.replace(b'id="accountPanel" hidden', b'id="accountPanel"'), "text/html; charset=utf-8")

    def do_POST(self):
        # Restrict paid calls to the local game. Never serve the checkout or cache.
        host = self.server.host
        if (self.headers.get("Host") != host or self.headers.get("Origin") != "http://" + host
                or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 65536:
                return self.send_error(400)
            data = json.loads(self.rfile.read(size))
            if self.path == "/voices":
                voices = account_voices(self.server.key)
                self.server.voices = {v["id"] for v in voices}
                return self.reply(json.dumps(voices).encode())
            if self.path != "/clip" or not isinstance(data, dict):
                return self.send_error(404)
            voice, line = data.get("voice"), data.get("line")
            if (not isinstance(voice, str) or voice not in self.server.voices
                    or not re.fullmatch(r"[a-zA-Z0-9_-]+", voice)
                    or not isinstance(line, str) or not 0 < len(line.strip()) <= 10000):
                return self.send_error(400)
            target = clip_path(CACHE, voice, line)
            with recording:
                if not target.exists():
                    CACHE.mkdir(mode=0o700, exist_ok=True)
                    audio = synthesize(line, voice, self.server.key)
                    temp = target.with_suffix(".part")
                    temp.write_bytes(audio)
                    temp.replace(target)
                self.reply(target.read_bytes(), "audio/mpeg")
        except (OSError, ValueError, KeyError, http.client.HTTPException) as error:
            message = str(error) if type(error) is ValueError else "Check your connection to api.elevenlabs.io."
            self.reply(json.dumps({"error": message}).encode(), status=502)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list-voices", action="store_true", help="Check access without generating speech")
    args = parser.parse_args()
    key = os.environ.get("ELEVENLABS_API_KEY") or getpass.getpass("ElevenLabs API key: ")
    if not key:
        sys.exit("An ElevenLabs API key is required.")
    if args.list_voices:
        for voice in account_voices(key):
            print(voice["name"])
        return
    with ThreadingHTTPServer(("127.0.0.1", 8765), Game) as server:
        server.host = "127.0.0.1:8765"
        server.key = key
        server.voices = set()
        print(f"Open http://{server.host}/ on this computer. Press Ctrl+C to stop.")
        server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, http.client.HTTPException) as error:
        sys.exit(str(error))
