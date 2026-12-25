# Simulated Voice Clips (`frontend/public/audio/`)

Drop short (8–15s) fictional `.mp3` clips here matching the paths in `content/scenarios/deepfake-verification/*.json`:

- `dewi-atm-hoax.mp3` — *The Viral Voice Note* (alarmed, forwarded "insider tip" warning)
- `laras-cloned-voice.mp3` — *The Cloned Voice Call* (urgent, shaky voice asking for Rp1.500.000)
- `galih-ceo-pitch.mp3` — *The Deepfake Video Pitch* (smooth, polished CEO pitch excerpt)

If an `.mp3` is missing, `VoiceNote.tsx` automatically opens the transcript and offers a browser speech preview instead of showing a broken player.
