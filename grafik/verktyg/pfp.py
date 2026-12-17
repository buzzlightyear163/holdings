import sys, numpy as np, cv2
sys.path.insert(0, '/home/claude/tools/gfx')
from mark import *
S = 2048
scale = 30.5   # px per unit -> mark ~1220px wide at 2048
cx, cy = S / 2, S / 2 + 10
m = mark_mask(S, scale, cx, cy, round_px=16)
h = height_from_mask(m, 92)
E_DEEP, E_MID, E_SOFT, E_LIGHT = hexc('023d29'), hexc('0b8a5c'), hexc('37c98d'), hexc('b6ebd2')

# A: white ceramic on emerald fluted glass
bg = fluted(S, S, 12, E_DEEP, E_MID, E_SOFT, E_LIGHT, cx=0.42, cy=0.7, spread=(0.75, 0.95), rib_light=0.5)
col = shade(m, h, (0.93, 0.95, 0.94), env_top=(1, 1, 1), env_bot=(0.32, 0.52, 0.42), spec_pow=160, ka=0.5, kd=0.45, box=0.55, fres0=0.12)
save(composite(bg, col, m, shadow=0.5, sh_off=(0, 34), sh_blur=40), '/home/claude/gfx/pfp-A.png', (1024, 1024))

# B: emerald ceramic on light paper with the dotted grid
paper = np.ones((S, S, 3), np.float32) * np.array(hexc('f3f2ee'), np.float32)
yy, xx = np.mgrid[0:S, 0:S]
dots = (((xx % 32) - 16) ** 2 + ((yy % 32) - 16) ** 2) < 9
paper[dots] *= 0.86
v = np.sqrt(((xx - S / 2) / S) ** 2 + ((yy - S / 2) / S) ** 2)
paper *= (1 - 0.12 * np.clip(v * 1.6, 0, 1))[..., None]
col = shade(m, h, hexc('0b8a5c'), env_top=(0.95, 1, 0.97), env_bot=(0.01, 0.12, 0.07), kd=0.5, ka=0.36, spec_pow=180, box=0.8, fres0=0.06)
save(composite(paper, col, m, shadow=0.38, sh_off=(0, 40), sh_blur=46), '/home/claude/gfx/pfp-B.png', (1024, 1024))

# C: glowing emerald glass on near-black
dark = np.ones((S, S, 3), np.float32) * np.array(hexc('050907'), np.float32)
dark += np.array(E_MID, np.float32) * (np.exp(-(v * 3.2) ** 2) * 0.22)[..., None]
col = shade(m, h, hexc('12a870'), env_top=(0.8, 1, 0.9), env_bot=(0.0, 0.06, 0.04), kd=0.42, ka=0.28, emission=0.3, spec_pow=200, box=0.7, fres0=0.06)
save(composite(dark, col, m, shadow=0.0, glow=E_SOFT, glow_amt=0.55, glow_blur=110), '/home/claude/gfx/pfp-C.png', (1024, 1024))
print('ok')
