"""Run with python3 -m unittest discover -s tests. Never contact ElevenLabs."""

import base64
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from tools import elevenlabs_pack as builder


class PackTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "lesson.kr-script.json"
        self.output = self.path.with_name("lesson.kr-voice.json")
        self.script = {
            "format": "kr-script-v1",
            "tsv": "Colour?\tPink\tRock\tDog\tTree",
            "settings": {"speakQ": "question", "speakA": "answer", "style": "neutral"},
            "lines": ["Colour?", "The correct answer is Pink.", "Colour?"],
        }
        self.path.write_text(json.dumps(self.script), encoding="utf8")
        self.enter_mock(patch.object(builder, "getproxies", return_value={}))
        self.conn = self.enter_mock(patch("http.client.HTTPSConnection"))
        response = self.conn.return_value.getresponse.return_value
        response.status = 200
        response.getheader.return_value = "audio/mpeg"
        response.read.return_value = b"example clip"
        self.enter_mock(patch.dict("os.environ", {"ELEVENLABS_API_KEY": "dummy-test-key"}))
        self.enter_mock(patch("sys.stdout", new_callable=io.StringIO))
        self.prompt = self.enter_mock(patch("builtins.input", return_value="y"))

    def enter_mock(self, patcher):
        self.addCleanup(patcher.stop)
        return patcher.start()

    def test_dry_run_and_declined_confirmation(self):
        builder.make_pack(self.path, None, dry_run=True)
        self.prompt.assert_not_called()
        self.prompt.return_value = "n"
        builder.make_pack(self.path, "testVoice")
        self.conn.assert_not_called()
        self.assertFalse(self.output.exists())

    def test_request_pack_deduplication_and_cache(self):
        builder.make_pack(self.path, "testVoice")
        self.assertEqual(self.conn.call_count, 2)
        self.conn.assert_called_with("api.elevenlabs.io", timeout=60)
        req = self.conn.return_value.request.call_args_list[0].args
        self.assertEqual(req[:2], ("POST", "/v1/text-to-speech/testVoice?output_format=mp3_44100_128"))
        self.assertEqual(json.loads(req[2]), {"text": "Colour?", "model_id": "eleven_multilingual_v2"})
        self.assertEqual(req[3]["xi-api-key"], "dummy-test-key")
        pack = json.loads(self.output.read_bytes())
        self.assertEqual(pack["format"], "kr-voice-v1")
        self.assertEqual(pack["settings"], self.script["settings"])
        self.assertEqual(pack["tsv"], self.script["tsv"])
        self.assertEqual(base64.b64decode(pack["clips"]["Colour?"]), b"example clip")
        self.assertNotIn("dummy-test-key", self.output.read_text())
        with self.assertRaisesRegex(ValueError, "exists"):
            builder.make_pack(self.path, "testVoice")
        self.output.rename(self.output.with_suffix(".backup"))
        builder.make_pack(self.path, "testVoice")
        self.assertEqual(self.conn.call_count, 2)
        self.prompt.assert_called_once()

    def test_failed_api_call_is_not_packaged_and_cannot_redirect_key(self):
        self.conn.return_value.getresponse.return_value.status = 307
        with self.assertRaisesRegex(ValueError, "HTTP 307"):
            builder.make_pack(self.path, "testVoice")
        self.assertEqual(self.conn.call_count, 1)
        self.assertFalse(self.output.exists())
        with self.assertRaisesRegex(ValueError, "voice ID"):
            builder.make_pack(self.path, "example.com/path")
        self.assertEqual(self.conn.call_count, 1)

    def test_voice_pages_through_proxy(self):
        response = self.conn.return_value.getresponse.return_value
        response.read.side_effect = [
            b'{"voices":[{"name":"A","voice_id":"a"}],"has_more":true,"next_page_token":"next"}',
            b'{"voices":[{"name":"B","voice_id":"b"}],"has_more":false}',
        ]
        with patch.object(builder, "getproxies", return_value={"https": "http://proxy:1234"}), \
                patch.object(builder, "proxy_bypass", return_value=False):
            voices = builder.account_voices("test")
        self.assertEqual([v["name"] for v in voices], ["A", "B"])
        self.conn.return_value.set_tunnel.assert_called_with("api.elevenlabs.io", 443)
        self.assertIn("next_page_token=next", self.conn.return_value.request.call_args.args[1])
