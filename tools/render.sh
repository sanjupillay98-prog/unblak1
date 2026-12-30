set -e
g++ -O3 -ffast-math -fopenmp turn.cpp -o turn
export OMP_NUM_THREADS=6
convert front.webp pair.webp -colorspace Gray -depth 8 gray:- | ./turn "$@" | ffmpeg -loglevel error -y -f rawvideo -s 1080x1080 -pix_fmt rgb24 -r 30 -i - -c:v libx264 -threads 3 -preset fast -crf 16 -pix_fmt yuv420p -movflags +faststart ../Run/public/films/void-orbit.mp4
