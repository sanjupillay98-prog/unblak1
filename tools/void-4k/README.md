# VOID apparel tin • V2
The packaging, lid, rolled fabric and back illustration are design concepts. The UNBLAK wordmark is sampled from ../front.webp. Rendering is optional. From this folder use Blender 4, Python with Pillow, ImageMagick with Montserrat Regular (update the font path in print.sh as needed), g++ and FFmpeg.

```sh
blender -b -P can.py -- --full
blender -b -P open.py
python prepare.py
sh print.sh
g++ -O3 -fopenmp composite.cpp -o composite
./composite | ffmpeg -f rawvideo -pix_fmt rgb24 -s 3840x2160 -r 30 -i - -an -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart UNBLAK-VOID-Apparel-4K.mp4
ffmpeg -i UNBLAK-VOID-Apparel-4K.mp4 -vf 'crop=2160:2160,scale=1440:1440:flags=lanczos' -an -c:v libx264 -preset veryfast -crf 19 -movflags +faststart void-orbit.mp4
```
For the gallery use frame 0, opened.png and frame 120. The full master is provided separately. The original reference files in the parent folder are retained for reproducibility.
