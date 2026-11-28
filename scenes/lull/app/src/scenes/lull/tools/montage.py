# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Contact sheet from stills: python montage.py <dir> [cols] [tileWidth] [out]  (labels each tile with its time)
import glob, os, subprocess, sys
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 3; tw = int(sys.argv[3]) if len(sys.argv) > 3 else 640
out = sys.argv[4] if len(sys.argv) > 4 else os.path.join(d, 'sheet.png')
fs = sorted(f for f in glob.glob(os.path.join(d, 'f_*.png')))
args, flt = [], ''
for i, f in enumerate(fs):
    args += ['-i', os.path.abspath(f)]
    lab = os.path.basename(f)[2:-4].lstrip('0') or '0'
    flt += f"[{i}]scale={tw}:-1,drawtext=fontfile=arial.ttf:text='{lab}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[s{i}];"
n = len(fs); rows = (n + cols - 1) // cols
lay = '|'.join(f"{(i % cols) * tw}_{(i // cols)}*h0".replace('*h0', '') for i in range(n))
# xstack layout needs pixel offsets: compute tile height from the first image's aspect (assume all equal)
import struct
with open(fs[0], 'rb') as fh:
    fh.read(16); w, h = struct.unpack('>II', fh.read(8))
th = round(h * tw / w)
lay = '|'.join(f"{(i % cols) * tw}_{(i // cols) * th}" for i in range(n))
flt += ''.join(f'[s{i}]' for i in range(n)) + f"xstack=inputs={n}:layout={lay}:fill=black"
subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', flt, os.path.abspath(out)], check=True, cwd='C:/Windows/Fonts')
print(out)
