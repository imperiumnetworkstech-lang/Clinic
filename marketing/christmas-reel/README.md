# Christmas reel

A 10-second 3D reel of little Santas fixing a giant tooth (1080 × 1920). Everything is made by code: no stock footage, no recorded music.

1. `scene.py` (with the Santa in `characters.py`) renders the 3D frames with Blender's Python module (needs an NVIDIA card; about 25 minutes):
   `python scene.py <frames dir> 0 249 1 22 75`
2. `sound.py` makes the music and effects: `python sound.py <sound.wav>`
3. `titles.py` adds the words, sparkle, snow and logo: `python titles.py <frames dir> <sound.wav> out/santa.mp4`

Font: Caprasimo (SIL Open Font License). Words and caption need the doctor's approval before posting.
