# Mandarin café

`app/` is the whole app: plain files, no build step. Put that folder on any https host and open it on a phone.

- `content.js`: words, sentences and the seven days. Start here to add a new week.
- `app.js`: sessions, repetition, recording and screens. `tune.js`: finds the tone in a recording.
- `sw.js`: offline copy. Change the name in `CACHE` when sounds, fonts or icons change.

`tools/` is only needed for new audio or to re-test the tone checker. Each file starts with how to run it.

1. `make-voice.py` makes sentence clips and rejects any that a speech recogniser mishears.
2. `build-audio.mjs` fetches the human recordings, evens the volume and writes `app/audio`.
3. `check-voice.py` checks finished clips. `test-tune.mjs` measures the tone checker.

Sound credits: Audio-CMN (CC BY-SA 4.0), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, trimmed and evened in volume. Sentences: Matcha-TTS voice trained on Databaker's CSMSC recordings, non-commercial use only. Font: Andika (SIL Open Font License).

## Putting a new version online

The site is the `app/` folder, served from the `gh-pages` branch. After committing:

    git push origin main
    git subtree push --prefix app origin gh-pages
