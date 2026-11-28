# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Review strips from a rendered video: one labelled grid per window (default 30 s at 1 fps, 6 columns).
#   python strips.py <video.mp4> <outdir> [window_s=30] [fps=1] [cols=6]
import os, subprocess, sys, glob, shutil
vid, out = sys.argv[1], sys.argv[2]
win = float(sys.argv[3]) if len(sys.argv) > 3 else 30.0
fps = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 6
os.makedirs(out, exist_ok=True)
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vid]).decode().strip())
t0 = 0.0
while t0 < dur - 0.01:
    t1 = min(dur, t0 + win); tmp = os.path.join(out, '_tmp'); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(t1 - t0), '-i', vid, '-vf', f'fps={fps},scale=320:-1', os.path.join(tmp, 'f_%03d.png')], check=True)
    fs = sorted(glob.glob(os.path.join(tmp, 'f_*.png')))
    args, flt = [], ''
    for i, f in enumerate(fs):
        args += ['-i', os.path.abspath(f)]
        flt += f"[{i}]drawtext=fontfile=arial.ttf:text='{t0 + i / fps:.1f}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6[s{i}];"
    n = len(fs); lay = '|'.join(f"{(i % cols) * 320}_{(i // cols) * 180}" for i in range(n))
    flt += ''.join(f'[s{i}]' for i in range(n)) + f"xstack=inputs={n}:layout={lay}:fill=black"
    dst = os.path.abspath(os.path.join(out, f'strip_{int(t0):03d}.png'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', flt, dst], check=True, cwd='C:/Windows/Fonts')
    print(dst); t0 = t1
shutil.rmtree(os.path.join(out, '_tmp'), ignore_errors=True)
