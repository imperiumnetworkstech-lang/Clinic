# Instagram reels

Vertical (1080 × 1920) reels for Expressions Dental Clinic, built with
[Remotion](https://www.remotion.dev) and Remotion's official agent skill (`remotion-best-practices`).

Status: **needs-doctor-review.** Dr. Sandeep approves each reel and caption before posting.

| Reel                | Words in               | Hook                                                                      |
| ------------------- | ---------------------- | ------------------------------------------------------------------------- |
| `brushing-mistakes` | `content/scripts.json` | "You've brushed thousands of times. But are you actually doing it right?" |
| `bleeding-gums`     | `content/scripts.json` | "Ever spit pink after brushing? Don't ignore that."                       |
| `knocked-out-tooth` | `content/scripts.json` | "If a tooth gets knocked out, the clock starts now."                      |
| `dental-implants`   | `content/topics.json`  | "Missing a tooth?"                                                        |
| `all-on-4-implants` | `content/topics.json`  | "Missing most of your teeth?"                                             |
| `dental-veneers`    | `content/topics.json`  | "What are veneers, really?"                                               |
| `smile-design`      | `content/topics.json`  | "What is smile designing?"                                                |
| `teeth-whitening`   | `content/topics.json`  | "Teeth looking darker than before?"                                       |
| `clear-aligners`    | `content/topics.json`  | "Straighter teeth, no wires?"                                             |

Captions for Instagram are in `content/captions.md` and `content/topics-captions.md`.

## Rules these reels follow (NMC notice R-13014/01/2024-Ethics)

- Every frame shows "AI-generated"; the end card says the video and voice are AI-generated.
- No before/after pictures, testimonials, ratings, prices, offers, "best/painless" claims or
  "book now" asks. No stock person is presented as the clinic's dentist. The website and WhatsApp
  number appear only as contact information.
- Health information only, with "General information, not medical advice."

## Make the reels

1. Edit the words and voice settings in `content/scripts.json` / `content/topics.json`. Each scene
   names its footage (`footage`), and optionally `"fit": "band"` (landscape shot kept whole in a
   framed band), `start` (second of the clip to start from) and `rate` (playback speed).
2. Fetch and prepare the treatment footage listed in `content/footage.json`:

   ```powershell
   python scripts/footage.py
   ```

3. Record the voice (Kokoro-82M, an open-source neural voice that runs locally):

   ```powershell
   $env:KOKORO_MODELS = "D:\edc-pdf-tools\kokoro-models"; python scripts/voice.py topics
   ```

   It needs the `kokoro-onnx` Python package and the model files `kokoro-v1.0.onnx`
   (huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX, `onnx/model.onnx`) and `voices-v1.0.bin`
   (github.com/thewh1teagle/kokoro-onnx releases). Set `"engine": "edge"` to use a Microsoft
   neural voice through `edge-tts` instead.

4. Preview in Remotion Studio with `npm run dev`, or render (all, or one id):

   ```powershell
   node scripts/render.mjs
   ```

   Finished files land in `out/`, loudness-matched to -14 LUFS.

## Assets and licences

- Treatment footage (`public/footage/n` and `public/footage/p`, not committed): Pexels videos and
  photos (pexels.com/license) and Pixabay animations 4014 and 4018 (Pixabay content licence). Each
  item and what it shows is listed in `content/footage.json`. Both licences allow free commercial use
  without credit. The Invisalign box seen in one photo is a trademark of Align Technology; it is shown
  only where the voice names the brand as an example.
- Older footage (`public/footage/*.mp4`, `public/footage/v`): Mixkit and Pexels free stock video.
- Music and sound effects (`public/audio`, not committed): Mixkit "Motivating Mornings", "Digital Clouds",
  "Running Out of Time", whoosh #1489 and pop #2357. The Mixkit licence allows use in social media
  posts without credit.
- Clinic tour (`clinic-tour` in `src/ClinicTour.tsx`): its phone clips, ElevenLabs voiceover and music
  go in `public/tour` and are not committed. Word timings are in `src/data/tour.json`.
- Mapusa clinic tour (`mapusa-tour`, same file, needs-doctor-review): clips from the clinic's own shoot, an
  AI voice (Microsoft `en-IN-NeerjaExpressiveNeural`, stated on the end card) and Mixkit "Motivating Mornings"
  go in `public/mapusa` and are not committed. Word timings are in `src/data/tour-mapusa.json`. Only shots
  with no patient in them are used; treatment, consultation and scan clips are left out on purpose.
- Logo (`public/brand/logo.png`): the clinic logo with a transparent background, including inside
  the letters.
- Remotion is free for individuals and companies with up to 3 people; larger companies need a
  Remotion company licence (remotion.dev/license).
