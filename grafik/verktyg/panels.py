import sys, numpy as np, cv2
sys.path.insert(0, '/home/claude/tools/gfx')
from mark import *
E = [hexc('023d29'), hexc('0b8a5c'), hexc('37c98d'), hexc('b6ebd2')]
# banner glass: 640x500 at 2x
bg = fluted(1280, 1000, 11, *E, cx=0.45, cy=0.85, spread=(0.7, 0.9), rib_light=0.5)
save(bg, '/home/claude/tools/gfx/banner-glass.png')
# launch panel with the white ceramic mark: 760x900 at 2x
W, H = 1520, 1800
bg = fluted(W, H, 12, *E, cx=0.45, cy=0.72, spread=(0.8, 0.85), rib_light=0.5)
m = mark_mask((W, H), 26.0, W / 2, H / 2 + 20, round_px=14)
h = height_from_mask(m, 80)
col = shade(m, h, (0.93, 0.95, 0.94), env_top=(1, 1, 1), env_bot=(0.32, 0.52, 0.42), spec_pow=160, ka=0.5, kd=0.45, box=0.55, fres0=0.12)
save(composite(bg, col, m, shadow=0.5, sh_off=(0, 34), sh_blur=40), '/home/claude/tools/gfx/launch-panel.png')
print('ok')
