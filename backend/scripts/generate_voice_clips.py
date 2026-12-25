"""Generate smooth, emotional simulated voice clips for AI & Deepfake Verification.

Outputs compact MP3s directly into frontend/public/audio/ matching the paths in
content/scenarios/deepfake-verification/*.json.

Supports:
  - Gemini TTS (default, uses GEMINI_API_KEY from backend/.env)
  - ElevenLabs (--provider elevenlabs, uses ELEVENLABS_API_KEY from backend/.env)

Run from the repo root:
    backend/.venv/Scripts/python backend/scripts/generate_voice_clips.py
    backend/.venv/Scripts/python backend/scripts/generate_voice_clips.py --only laras-cloned-voice
"""
import argparse
import base64
import json
import os
import subprocess
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
AUDIO_DIR = REPO_ROOT / "frontend" / "public" / "audio"
SCENARIO_DIR = REPO_ROOT / "content" / "scenarios" / "deepfake-verification"

load_dotenv(BACKEND_DIR / ".env")

GEMINI_TTS_MODELS = [
    "gemini-2.5-flash-preview-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-3.8-flash-tts",
]

# Tuned acting direction per clip so each sounds natural and emotionally believable (not robotic).
CLIPS = {
    "dewi-atm-hoax": {
        "scenario": "viral-voice-hoax.json",
        "filename": "dewi-atm-hoax.mp3",
        "gemini_voice": "Kore",  # clear, relatable adult female voice
        "elevenlabs_voice": "21m00Tcm4TlvDq8ikWAM",  # Rachel (warm expressive female)
        "style": (
            "Speak like a real worried woman in her 30s sending a hushed, urgent voice note "
            "to her family WhatsApp group. Natural breathing, slightly faster pace, genuine concern "
            "and alarm — smooth and human, never robotic or overly theatrical:"
        ),
        "text": (
            "Hey, just a heads-up... my uncle works inside the bank, and he told us all ATMs are "
            "shutting down tomorrow morning for an emergency freeze. Pull out whatever cash you need "
            "tonight, and please forward this to your family before it hits the news!"
        ),
        "eleven_settings": {"stability": 0.35, "similarity_boost": 0.8, "style": 0.55, "use_speaker_boost": True},
    },
    "laras-cloned-voice": {
        "scenario": "cloned-family-call.json",
        "filename": "laras-cloned-voice.mp3",
        "gemini_voice": "Leda",  # youthful, expressive younger-sister female voice
        "elevenlabs_voice": "EXAVITQu4vr4xnSDxMaL",  # Bella/Sarah (soft expressive young female)
        "style": (
            "Speak like a frightened young woman in her early 20s sending a desperate, breathless "
            "voice note right after a minor fender-bender. Slightly shaky voice, soft catch in her "
            "breath, pleading warmth, natural pauses, genuine fear and urgency — smooth, intimate, "
            "and emotionally realistic like a close younger sister, never robotic:"
        ),
        "text": (
            "Kak, please listen... my phone cracked in a small fender-bender and I'm using my friend's "
            "number. Can you transfer one point five million to his e-wallet right now so they let me "
            "go? Please don't tell Mom yet... I'm really scared."
        ),
        "eleven_settings": {"stability": 0.25, "similarity_boost": 0.82, "style": 0.72, "use_speaker_boost": True},
    },
    "galih-ceo-pitch": {
        "scenario": "deepfake-ceo-video.json",
        "filename": "galih-ceo-pitch.mp3",
        "gemini_voice": "Charon",  # smooth, composed male voice
        "elevenlabs_voice": "pNInz6obpgDQGcFmaJgB",  # Adam (smooth confident male)
        "style": (
            "Speak like a smooth, confident tech founder giving an exclusive announcement on a clean "
            "microphone. Calm authority, subtle warmth, persuasive unhurried pacing — studio-polished "
            "and believable:"
        ),
        "text": (
            "For the next twelve hours only, early members who join our new AI growth fund will "
            "receive doubled returns within seven days. Spots close at midnight — use the private "
            "launch link shared with this message."
        ),
        "eleven_settings": {"stability": 0.55, "similarity_boost": 0.82, "style": 0.35, "use_speaker_boost": True},
    },
}


def _pcm_or_bytes_to_mp3(audio_bytes: bytes, mime_type: str, dst: Path) -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    if "pcm" in mime_type.lower() or "l16" in mime_type.lower():
        rate = "24000"
        for part in mime_type.split(";"):
            part = part.strip().lower()
            if part.startswith("rate="):
                rate = part.split("=", 1)[1]
        cmd = [
            "ffmpeg", "-y", "-f", "s16le", "-ar", rate, "-ac", "1", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", "44100",
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            str(dst),
        ]
    else:
        cmd = [
            "ffmpeg", "-y", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", "44100",
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            str(dst),
        ]
    proc = subprocess.run(cmd, input=audio_bytes, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {dst.name}: {proc.stderr.decode(errors='replace')[-400:]}")


def _generate_gemini(clip_id: str, cfg: dict) -> Path:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not set in backend/.env")

    prompt = f"{cfg['style']}\n\n\"{cfg['text']}\""
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": cfg["gemini_voice"]}
                }
            },
        },
    }

    last_err = None
    for model in GEMINI_TTS_MODELS:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        try:
            r = httpx.post(url, json=body, headers={"x-goog-api-key": key}, timeout=60.0)
        except httpx.HTTPError as e:
            last_err = f"{model}: {e}"
            continue
        if r.status_code != 200:
            last_err = f"{model} HTTP {r.status_code}: {r.text[:250]}"
            continue
        data = r.json()
        try:
            part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
            raw = base64.b64decode(part["data"])
            mime = part.get("mimeType", "audio/L16;codec=pcm;rate=24000")
        except (KeyError, IndexError) as e:
            last_err = f"{model} unexpected payload: {e} {str(data)[:200]}"
            continue

        dst = AUDIO_DIR / cfg["filename"]
        _pcm_or_bytes_to_mp3(raw, mime, dst)
        print(f"OK [gemini:{model}] {clip_id} -> {dst.name} ({dst.stat().st_size} bytes, voice={cfg['gemini_voice']})")
        return dst

    raise RuntimeError(f"All Gemini TTS models failed for {clip_id}. Last error: {last_err}")


def _generate_elevenlabs(clip_id: str, cfg: dict) -> Path:
    key = os.getenv("ELEVENLABS_API_KEY")
    if not key:
        raise RuntimeError("ELEVENLABS_API_KEY is not set in backend/.env")

    voice_id = cfg["elevenlabs_voice"]
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128"
    body = {
        "text": cfg["text"],
        "model_id": os.getenv("ELEVENLABS_MODEL", "eleven_multilingual_v2"),
        "voice_settings": cfg["eleven_settings"],
    }
    r = httpx.post(url, json=body, headers={"xi-api-key": key, "Accept": "audio/mpeg"}, timeout=60.0)
    if r.status_code != 200:
        raise RuntimeError(f"ElevenLabs HTTP {r.status_code}: {r.text[:300]}")
    dst = AUDIO_DIR / cfg["filename"]
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(r.content)
    print(f"OK [elevenlabs] {clip_id} -> {dst.name} ({dst.stat().st_size} bytes)")
    return dst


def _probe_duration(mp3_path: Path) -> str:
    proc = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(mp3_path)],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        return "0:12"
    sec = float(json.loads(proc.stdout)["format"]["duration"])
    total = max(1, round(sec))
    return f"{total // 60}:{total % 60:02d}"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--provider", choices=["gemini", "elevenlabs"], default="gemini")
    parser.add_argument("--only", choices=list(CLIPS), action="append", default=None)
    args = parser.parse_args()

    targets = args.only or list(CLIPS)
    for clip_id in targets:
        cfg = CLIPS[clip_id]
        dst = _generate_elevenlabs(clip_id, cfg) if args.provider == "elevenlabs" else _generate_gemini(clip_id, cfg)
        dur = _probe_duration(dst)
        print(f"   duration={dur}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
