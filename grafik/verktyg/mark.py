"""HOLDINGS mark renderer: draws the stepped-H mask with cairo, turns it into a beveled
height map and shades it as glossy ceramic / glass. Used for pfp, banner and launch art."""
import math, numpy as np, cv2, cairocffi as cairo

def mark_mask(size, scale, cx, cy, round_px=0):
    """Antialiased mask (float 0..1) of the mark centred at (cx, cy). scale = px per mark unit (viewBox 40x36)."""
    W = H = size if isinstance(size, int) else None
    w, h = (size, size) if isinstance(size, int) else size
    surf = cairo.ImageSurface(cairo.FORMAT_A8, w, h)
    c = cairo.Context(surf)
    c.translate(cx - 20 * scale, cy - 18 * scale)
    c.scale(scale, scale)
    def rrect(x, y, ww, hh, r):
        c.new_sub_path()
        c.arc(x + ww - r, y + r, r, -math.pi / 2, 0)
        c.arc(x + ww - r, y + hh - r, r, 0, math.pi / 2)
        c.arc(x + r, y + hh - r, r, math.pi / 2, math.pi)
        c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
        c.close_path()
    rrect(0.5, 10, 8.5, 26, 1.4)
    rrect(31, 0, 8.5, 36, 1.4)
    # stepped crossbar, overlapping the pillars a little so the union is clean
    c.move_to(8.4, 19.5); c.line_to(18, 19.5); c.line_to(18, 11); c.line_to(31.6, 11)
    c.line_to(31.6, 17.5); c.line_to(22.5, 17.5); c.line_to(22.5, 26); c.line_to(8.4, 26); c.close_path()
    c.set_source_rgba(0, 0, 0, 1)
    c.fill()
    m = np.frombuffer(surf.get_data(), np.uint8).reshape(h, surf.get_stride())[:, :w].astype(np.float32) / 255
    if round_px:
        # round every corner (inner ones too) by blurring and re-thresholding the shape
        b = cv2.GaussianBlur(m, (0, 0), round_px)
        m = np.clip((b - 0.5) * 6 + 0.5, 0, 1)
        m = np.clip((cv2.GaussianBlur(m, (0, 0), 0.8) - 0.5) * 1.6 + 0.5, 0, 1)
    return m

def height_from_mask(m, bevel):
    """Rounded bevel: flat top, pillowed edges of radius `bevel` px."""
    mb = (m > 0.5).astype(np.uint8)
    d = cv2.distanceTransform(mb, cv2.DIST_L2, 5).astype(np.float32)
    t = np.clip(d / bevel, 0, 1)
    h = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)) * bevel
    h = cv2.GaussianBlur(h, (0, 0), max(1.0, bevel / 14))
    return h

def normals(h, strength=1.0):
    gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8.0 * strength
    gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8.0 * strength
    n = np.dstack([-gx, -gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n

def shade(m, h, base, *, gloss=1.0, env_top=(1, 1, 1), env_bot=(0.25, 0.27, 0.26), emission=0.0, kd=0.55, ka=0.42, spec_pow=70, sheen=0.35, box=0.9, fres0=0.08):
    n = normals(h)
    V = np.array([0, 0, 1.0], np.float32)
    L = np.array([-0.45, -0.75, 0.65], np.float32); L /= np.linalg.norm(L)
    L2 = np.array([0.7, 0.35, 0.6], np.float32); L2 /= np.linalg.norm(L2)
    ndl = np.clip((n * L).sum(2), 0, 1)
    ndl2 = np.clip((n * L2).sum(2), 0, 1)
    Hh = (L + V); Hh /= np.linalg.norm(Hh)
    ndh = np.clip((n * Hh).sum(2), 0, 1)
    ndv = np.clip(n[..., 2], 0, 1)
    R = 2 * ndv[..., None] * n - V
    up = np.clip(-R[..., 1] * 0.5 + 0.5, 0, 1) ** 1.4
    env = np.array(env_bot, np.float32) * (1 - up[..., None]) + np.array(env_top, np.float32) * up[..., None]
    def band(x, a, b, c, d):
        return np.clip((x - a) / (b - a), 0, 1) * np.clip((d - x) / (d - c), 0, 1)
    # two studio softboxes: a wide one above, a thin strip on the right
    sb = band(-R[..., 1], 0.32, 0.5, 0.78, 0.95) * band(R[..., 0], -0.75, -0.45, 0.25, 0.55)
    sb2 = band(R[..., 0], 0.45, 0.6, 0.75, 0.9) * 0.55
    fres = fres0 + (1 - fres0) * (1 - ndv) ** 3
    base = np.array(base, np.float32)
    col = base * (ka + kd * ndl[..., None] + 0.16 * ndl2[..., None])
    col = col * (1 - 0.35 * fres[..., None] * gloss) + env * (fres * gloss)[..., None] * 0.85
    col = col + ((sb + sb2) * box * gloss)[..., None] * (0.35 + 0.65 * fres[..., None])
    col = col + (ndh ** spec_pow * 1.2 * gloss)[..., None] + (ndh ** 14 * sheen * gloss * 0.3)[..., None]
    col = col + base * emission
    return np.clip(col, 0, 1)

def composite(bg, col, m, shadow=0.45, sh_off=(0, 26), sh_blur=34, glow=None, glow_amt=0.0, glow_blur=90):
    """bg float HxWx3, col shaded mark, m mask."""
    out = bg.copy()
    if glow is not None and glow_amt:
        g = cv2.GaussianBlur(m, (0, 0), glow_blur)
        out = out + np.array(glow, np.float32) * (g * glow_amt)[..., None]
    if shadow:
        M = np.float32([[1, 0, sh_off[0]], [0, 1, sh_off[1]]])
        s = cv2.warpAffine(m, M, (m.shape[1], m.shape[0]))
        s = cv2.GaussianBlur(s, (0, 0), sh_blur)
        out = out * (1 - shadow * s[..., None])
        c = cv2.GaussianBlur(m, (0, 0), 6)
        out = out * (1 - 0.25 * c[..., None])
    out = out * (1 - m[..., None]) + col * m[..., None]
    return np.clip(out, 0, 1)

def fluted(w, h, ribs, deep, mid, soft, light, cx=0.5, cy=0.62, spread=(0.55, 0.85), rib_light=0.55, rib_dark=0.16):
    """Emerald fluted glass like the site's hero: radial glow seen through vertical ribs."""
    xs = np.arange(w, dtype=np.float32)
    rw = w / ribs
    u = (xs % rw) / rw
    idx = np.floor(xs / rw)
    # each rib samples the gradient a bit shifted -> refraction feel
    xsrc = (idx + 0.42) / (ribs - 1) * w * 0.9 + w * 0.05 + (u - 0.5) * rw * 1.8
    X = np.broadcast_to(xsrc[None, :], (h, w)) / w
    Y = np.broadcast_to(np.arange(h, dtype=np.float32)[:, None], (h, w)) / h
    r = np.sqrt(((X - cx) / spread[0]) ** 2 + ((Y - cy) / spread[1]) ** 2)
    stops = [(0.0, deep), (0.35, mid), (0.75, soft), (1.15, light), (9, light)]
    out = np.zeros((h, w, 3), np.float32)
    for (a, ca), (b, cb) in zip(stops[:-1], stops[1:]):
        t = np.clip((r - a) / (b - a), 0, 1)
        sel = (r >= a) & (r < b)
        out[sel] = (np.array(ca) * (1 - t[sel, None]) + np.array(cb) * t[sel, None])
    hi = np.clip(1 - u / 0.24, 0, 1) * rib_light
    lo = np.clip((u - 0.7) / 0.3, 0, 1) * rib_dark
    out = out * (1 - lo[None, :, None]) + (1 - out) * hi[None, :, None] * 0.55
    return np.clip(out, 0, 1)

def hexc(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) / 255 for i in (0, 2, 4))

def save(img, path, size=None):
    u8 = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    if size:
        u8 = cv2.resize(u8, size, interpolation=cv2.INTER_AREA)
    cv2.imwrite(path, cv2.cvtColor(u8, cv2.COLOR_RGB2BGR))
