import sys
sys.path.insert(0, '/home/claude/tools/gfx')
from mark import *
E = [hexc('023d29'), hexc('0b8a5c'), hexc('37c98d'), hexc('b6ebd2')]
W, H = 1040, 1100   # 520x550 panel at 2x
bg = fluted(W, H, 9, *E, cx=0.45, cy=0.72, spread=(0.8, 0.85), rib_light=0.5)
m = mark_mask((W, H), 18.5, W / 2, H / 2 + 14, round_px=11)
h = height_from_mask(m, 58)
col = shade(m, h, (0.93, 0.95, 0.94), env_top=(1, 1, 1), env_bot=(0.32, 0.52, 0.42), spec_pow=160, ka=0.5, kd=0.45, box=0.55, fres0=0.12)
save(composite(bg, col, m, shadow=0.5, sh_off=(0, 24), sh_blur=30), '/home/claude/tools/gfx/og-panel.png')
print('ok')
