# Simulated Voice Clips (`frontend/public/audio/`)

Generated expressive simulated clips (96 kbps MP3, loudness-normalized via `ffmpeg`) matching `content/scenarios/deepfake-verification/*.json`:

- `dewi-atm-hoax.mp3` (`0:13`, female — `Kore`) — *The Viral Voice Note* (hushed, urgent warning)
- `laras-cloned-voice.mp3` (`0:14`, female — `Leda`) — *The Cloned Voice Call* (shaky, desperate younger sister)
- `galih-ceo-pitch.mp3` (`0:15`, male — `Charon`) — *The Deepfake Video Pitch* (smooth, confident founder pitch)

Regenerate with Gemini TTS (default) or ElevenLabs (`ELEVENLABS_API_KEY` in `backend/.env`):

```powershell
backend\.venv\Scripts\python backend\scripts\generate_voice_clips.py
backend\.venv\Scripts\python backend\scripts\generate_voice_clips.py --provider elevenlabs
```

If an `.mp3` is ever missing, `VoiceNote.tsx` automatically opens the transcript and offers a browser speech preview instead of showing a broken player.
