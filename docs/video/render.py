"""Compose the OvaCare walkthrough video from captured app states, narration timing and audio.

Usage: python3 render.py <capture_dir> <work_dir> <out_dir> [--preview t1,t2,...] [--fps 30]
Outputs: <out>/ovacare-walkthrough.mp4, .en.srt, .en.vtt, poster/thumbnail JPGs, narration script.
"""
import json, math, os, subprocess, sys, functools, argparse
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
import cairocffi as cairo
sys.path.insert(0, os.path.dirname(__file__))
from storyboard import SCENES, PERSON

W, H = 1920, 1080
PLUM, PLUM_DARK, LAV, INK, MUTED = (117, 65, 95), (86, 48, 71), (243, 231, 239), (48, 40, 49), (102, 94, 104)
BG_A, BG_B = (251, 246, 249), (241, 232, 243)
XF = 0.42  # crossfade seconds
# Desktop window geometry
CW, CH = 1472, 828
CX, CY = (W - CW) // 2, 126
BAR = 34
WIN = (CX, CY - BAR, CW, CH + BAR)
# Phone geometry
PSW, PSH, BEZ = 379, 820, 13

FONT_DIR = '/usr/share/fonts/opentype/inter/'
BN_DIR = os.path.expanduser('~/.fonts/')
WEIGHTS = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold'}

def ease(x):
    x = min(1.0, max(0.0, x))
    return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2

def ease_out(x):
    x = min(1.0, max(0.0, x)); return 1 - (1 - x) ** 3

# ------------------------------------------------------------------ text
@functools.lru_cache(None)
def font(size, weight=400, bengali=False):
    if bengali:
        return ImageFont.truetype(BN_DIR + f'NotoSansBengali-{min(700, max(400, weight))}.ttf', size, layout_engine=ImageFont.Layout.RAQM)
    return ImageFont.truetype(FONT_DIR + f'Inter-{WEIGHTS[weight]}.otf', size, layout_engine=ImageFont.Layout.RAQM)

def is_bn(ch): return '\u0980' <= ch <= '\u09ff'

def runs(text):
    out, cur, mode = [], '', None
    for ch in text:
        m = mode if ch.isspace() else (False if ch in '·,.:;!?-–—()\'"’“”/' else is_bn(ch))
        if mode is None: mode = m
        if m != mode and cur:
            out.append((cur, mode)); cur = ''
        mode = m; cur += ch
    if cur: out.append((cur, bool(mode)))
    return out

def measure(text, size, weight):
    return sum(font(size, weight, b).getlength(t) for t, b in runs(text))

def wrap(text, size, weight, maxw):
    words, lines, line = text.split(' '), [], ''
    for w in words:
        cand = (line + ' ' + w).strip()
        if line and measure(cand, size, weight) > maxw:
            lines.append(line); line = w
        else:
            line = cand
    if line: lines.append(line)
    return lines

@functools.lru_cache(None)
def text_rgba(text, size, weight=400, color=INK, maxw=None, lh=1.32, align='left'):
    lines = wrap(text, size, weight, maxw) if maxw else [text]
    widths = [measure(l, size, weight) for l in lines]
    tw = int(math.ceil(max(widths))) + 4
    lhpx = int(size * lh)
    th = lhpx * len(lines) + int(size * 0.35)
    im = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        x = 2 if align == 'left' else (tw - widths[i]) / 2
        for t, b in runs(l):
            f = font(size, weight, b)
            yoff = -int(size * 0.08) if b else 0
            d.text((x, i * lhpx + yoff), t, font=f, fill=color + (255,))
            x += f.getlength(t)
    return np.array(im)

# ------------------------------------------------------------------ compositing
def over(dst, rgba, x, y, alpha=1.0):
    """Alpha-composite an RGBA uint8 array onto an RGB uint8 frame (in place, clipped)."""
    if alpha <= 0.003: return
    h, w = rgba.shape[:2]
    x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x0 >= x1 or y0 >= y1: return
    src = rgba[y0 - y:y1 - y, x0 - x:x1 - x]
    a = src[..., 3:4].astype(np.float32) * (alpha / 255.0)
    region = dst[y0:y1, x0:x1]
    region[:] = (src[..., :3] * a + region * (1 - a)).astype(np.uint8)

def surface_to_rgba(surf):
    buf = np.ndarray((surf.get_height(), surf.get_width(), 4), np.uint8, buffer=surf.get_data())
    bgra = buf.copy()
    rgba = bgra[..., [2, 1, 0, 3]].astype(np.float32)
    a = rgba[..., 3:4] / 255.0
    rgba[..., :3] = np.where(a > 0, rgba[..., :3] / np.maximum(a, 1e-6), 0)
    return np.clip(rgba, 0, 255).astype(np.uint8)

def rrect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()

def shape(w, h, draw):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); c = cairo.Context(s); draw(c); s.flush()
    return surface_to_rgba(s)

def shadow(w, h, r, blur, opacity, pad):
    mask = np.zeros((h + 2 * pad, w + 2 * pad), np.float32)
    small = cv2.resize(mask, None, fx=.25, fy=.25)
    cv2.rectangle(small, (pad // 4, pad // 4), ((pad + w) // 4, (pad + h) // 4), 1.0, -1)
    small = cv2.GaussianBlur(small, (0, 0), min(blur, pad / 3.2) / 4)  # keep the falloff inside the canvas
    mask = cv2.resize(small, (w + 2 * pad, h + 2 * pad), interpolation=cv2.INTER_LINEAR)
    out = np.zeros(mask.shape + (4,), np.uint8); out[..., :3] = (60, 30, 55)
    out[..., 3] = np.clip(mask * 255 * opacity, 0, 255).astype(np.uint8)
    return out

def hexrgb(c): return tuple(v / 255 for v in c)

# ------------------------------------------------------------------ static assets
def make_background():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    t = (x / W * 0.6 + y / H * 0.4)[..., None]
    img = np.array(BG_A, np.float32) * (1 - t) + np.array(BG_B, np.float32) * t
    for cx, cy, r, col, a in [(0.1, 0.15, 0.30, (248, 222, 237), .75), (0.92, 0.9, 0.34, (234, 221, 248), .8), (0.78, 0.05, 0.22, (251, 233, 242), .7)]:
        d2 = ((x - cx * W) ** 2 + (y - cy * H) ** 2) / (r * W) ** 2
        w = (np.exp(-d2 * 2.2) * a)[..., None]
        img = img * (1 - w) + np.array(col, np.float32) * w
    return np.clip(img, 0, 255).astype(np.uint8)

LOGO_PATH = 'M12 9.5C5 8 6 1 11 4c1 .7 1 2 1 3 1-5 8-4 7 1-.2 1-1.5 2-4.5 4 6-1 7 6 2 7-2 .5-3-1-4.5-4.5-1 6-7 7-8 2-.5-2 1-3 4.5-4.5-5 1-7-5-2-6'

@functools.lru_cache(None)
def logo(size, tile=True):
    import cairosvg, io
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + (f'<rect width="32" height="32" rx="9" fill="#f3e7ef"/>' if tile else '') +
           f'<g transform="translate(4 4)" fill="none" stroke="#75415f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.4"/><path d="{LOGO_PATH}"/></g></svg>')
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=size, output_height=size)
    return np.array(Image.open(io.BytesIO(png)).convert('RGBA'))

def window_frame():
    pad = 60
    sh = shadow(CW, CH + BAR, 18, 38, 0.22, pad)
    def draw(c):
        rrect(c, 0, 0, CW, CH + BAR, 16); c.set_source_rgb(1, 1, 1); c.fill()
        c.rectangle(0, BAR - 1, CW, 1); c.set_source_rgba(*hexrgb((233, 224, 230)), 1); c.fill()
        for i, col in enumerate([(236, 120, 110), (240, 196, 90), (120, 200, 120)]):
            c.arc(22 + i * 20, BAR / 2, 6, 0, 2 * math.pi); c.set_source_rgba(*hexrgb(col), .75); c.fill()
        rrect(c, CW / 2 - 230, 7, 460, BAR - 14, 10); c.set_source_rgb(*hexrgb((246, 241, 245))); c.fill()
    win = shape(CW, CH + BAR, draw)
    url = text_rgba('ovacare-ai-bd.vercel.app/live.html', 15, 500, MUTED)
    return sh, pad, win, url

def phone_frame():
    pw, ph = PSW + 2 * BEZ, PSH + 2 * BEZ
    def draw(c):
        rrect(c, 0, 0, pw, ph, 54); c.set_source_rgb(*hexrgb((43, 34, 48))); c.fill()
        rrect(c, 2, 2, pw - 4, ph - 4, 52); c.set_source_rgba(1, 1, 1, .08); c.set_line_width(2); c.stroke()
    frame = shape(pw, ph, draw)
    mask = shape(PSW, PSH, lambda c: (rrect(c, 0, 0, PSW, PSH, 42), c.set_source_rgb(1, 1, 1), c.fill()))[..., 3]
    sh = shadow(pw, ph, 54, 34, 0.28, 60)
    return frame, mask, sh

def cursor_img():
    s = 2
    def draw(c):
        c.scale(s, s)
        c.move_to(4, 3); c.line_to(4, 25); c.line_to(9.5, 19.5); c.line_to(13.5, 28); c.line_to(17, 26.4); c.line_to(13, 18.2); c.line_to(20.5, 18.2); c.close_path()
        c.set_source_rgb(1, 1, 1); c.fill_preserve(); c.set_line_width(1.6); c.set_source_rgb(*hexrgb((40, 28, 38))); c.stroke()
    big = shape(26 * s, 32 * s, draw)
    sm = cv2.resize(big, (26, 32), interpolation=cv2.INTER_AREA)
    sh = np.zeros((40, 34, 4), np.uint8); sh[4:36, 6:32] = sm; sh[..., :3] = (40, 20, 35)
    sh[..., 3] = cv2.GaussianBlur((sh[..., 3] * 0.35).astype(np.uint8), (0, 0), 2.2)
    return sm, sh

@functools.lru_cache(None)
def pill(text, size=22, weight=600, fg=PLUM, bg=(255, 255, 255), padx=18, pady=10, icon=None, border=None):
    t = text_rgba(text, size, weight, fg)
    iw = 0 if icon is None else icon[2] + 10
    w, h = t.shape[1] + 2 * padx + iw, int(size * 1.35) + 2 * pady
    def draw(c):
        rrect(c, 0, 0, w, h, h / 2); c.set_source_rgba(*hexrgb(bg), 1); c.fill_preserve()
        if border: c.set_source_rgba(*hexrgb(border), 1); c.set_line_width(1.5); c.stroke()
    img = shape(w, h, draw)
    if icon is not None:
        ic = dot_icon(icon[1], icon[2]); ih = ic.shape[0]; over_rgba(img, ic, padx, (h - ih) // 2)
    over_rgba(img, t, padx + iw, (h - t.shape[0]) // 2 + 1)
    return img

def over_rgba(dst, src, x, y):
    h, w = src.shape[:2]
    a = src[..., 3:4].astype(np.float32) / 255
    region = dst[y:y + h, x:x + w].astype(np.float32)
    ra = region[..., 3:4] / 255
    outa = a + ra * (1 - a)
    rgb = (src[..., :3] * a + region[..., :3] * ra * (1 - a)) / np.maximum(outa, 1e-6)
    dst[y:y + h, x:x + w, :3] = rgb.astype(np.uint8); dst[y:y + h, x:x + w, 3:4] = (outa * 255).astype(np.uint8)

@functools.lru_cache(None)
def dot_icon(color=PLUM, size=12):
    return shape(size, size, lambda c: (c.arc(size / 2, size / 2, size / 2 - .5, 0, 7), c.set_source_rgb(*hexrgb(color)), c.fill()))

@functools.lru_cache(None)
def check_icon(size=34):
    def draw(c):
        c.arc(size / 2, size / 2, size / 2, 0, 7); c.set_source_rgb(*hexrgb(LAV)); c.fill()
        c.move_to(size * .3, size * .52); c.line_to(size * .45, size * .66); c.line_to(size * .71, size * .36)
        c.set_source_rgb(*hexrgb(PLUM)); c.set_line_width(2.6); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
    return shape(size, size, draw)

@functools.lru_cache(None)
def card(w, h, r=22, fill=(255, 255, 255), border=(236, 224, 232)):
    def draw(c):
        rrect(c, 1, 1, w - 2, h - 2, r); c.set_source_rgb(*hexrgb(fill)); c.fill_preserve(); c.set_source_rgb(*hexrgb(border)); c.set_line_width(1.5); c.stroke()
    return shape(w, h, draw)

@functools.lru_cache(None)
def ring(w, h, r=14):
    pad = 10
    def draw(c):
        rrect(c, pad, pad, w, h, r); c.set_source_rgba(*hexrgb((183, 125, 159)), .35); c.set_line_width(10); c.stroke()
        rrect(c, pad, pad, w, h, r); c.set_source_rgba(*hexrgb(PLUM), 1); c.set_line_width(3); c.stroke()
    return shape(w + 2 * pad, h + 2 * pad, draw), pad

# ------------------------------------------------------------------ captured states
class Shot:
    cache = {}
    def __init__(self, cap, name):
        self.meta = json.load(open(os.path.join(cap, name + '.json')))
        img = cv2.cvtColor(cv2.imread(os.path.join(cap, name + '.png')), cv2.COLOR_BGR2RGB)
        self.full = img
        self.half = cv2.resize(img, (img.shape[1] // 2, img.shape[0] // 2), interpolation=cv2.INTER_AREA)
        self.vw, self.vh = self.meta['viewport']['width'] * 2, self.meta['viewport']['height'] * 2
        self.page = self.meta['mode'] == 'page'
        self.H = img.shape[0]
        self.fixed = None
        if self.meta.get('fixed'):
            f = cv2.cvtColor(cv2.imread(os.path.join(cap, self.meta['fixed']['file'])), cv2.COLOR_BGR2RGB)
            r = [int(v) for v in self.meta['fixed']['rect']]
            f = cv2.resize(f, (r[2], r[3]), interpolation=cv2.INTER_AREA) if f.shape[1] != r[2] else f
            self.fixed = (f, r, cv2.resize(f, (r[2] // 2, r[3] // 2), interpolation=cv2.INTER_AREA))
        self.boxes = self.meta['boxes']
    @classmethod
    def get(cls, cap, name):
        if name not in cls.cache: cls.cache[name] = Shot(cap, name)
        return cls.cache[name]
    def view(self, s, half):
        img = self.half if half else self.full
        k = 2 if half else 1
        s = int(round(s / k)); vh = self.vh // k
        s = max(0, min(s, img.shape[0] - vh))
        v = img[s:s + vh]
        if self.fixed is not None:
            f, r, fh = self.fixed
            f = fh if half else f
            x, y = r[0] // k, r[1] // k
            v = v.copy(); hh, ww = min(f.shape[0], vh - y), min(f.shape[1], v.shape[1] - x)
            v[y:y + hh, x:x + ww] = f[:hh, :ww]
        return v

def cam_state(shot, target, prev):
    vw, vh = shot.vw, shot.vh
    maxs = max(0, shot.H - vh)
    if target == 'top':
        return (0.0, vw / 2, vh / 2, 1.0)
    kind = target[0]
    if kind == 'y':
        return (target[1] * maxs, vw / 2, vh / 2, target[2])
    _, name, zoom = target
    b = shot.boxes.get(name)
    if not b:
        print('  ! missing box', shot.meta['name'], name); return prev or (0.0, vw / 2, vh / 2, 1.0)
    x, y, w, h = b['r']
    if b['fixed'] or not shot.page:
        s = prev[0] if prev else 0.0
        if not shot.page: s = 0.0
        cy = y + h / 2 if not shot.page else y + h / 2
    else:
        s = min(maxs, max(0.0, y + h / 2 - vh / 2))
        cy = y + h / 2 - s
    z = max(1.0, min(zoom, 0.94 * vw / max(w, 1), 0.94 * vh / max(h, 1)))
    return (s, x + w / 2, cy, z)

def crop_of(shot, st):
    s, cx, cy, z = st
    w, h = shot.vw / z, shot.vh / z
    x = min(max(0, cx - w / 2), shot.vw - w); y = min(max(0, cy - h / 2), shot.vh - h)
    return x, y, w, h

def render_view(shot, st, out_w, out_h):
    x, y, w, h = crop_of(shot, st)
    scale = out_w / w
    half = scale <= 0.72
    v = shot.view(st[0], half)
    k = 0.5 if half else 1.0
    M = np.float32([[scale / k, 0, -x * scale], [0, scale / k, -y * scale]])
    return cv2.warpAffine(v, M, (out_w, out_h), flags=cv2.INTER_LINEAR if half else cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

def box_screen(shot, name, st, ox, oy, out_w):
    b = shot.boxes.get(name)
    if not b: return None
    x, y, w, h = b['r']
    if shot.page and not b['fixed']: y -= st[0]
    cx, cy, cw, ch = crop_of(shot, st)
    sc = out_w / cw
    return (ox + (x - cx) * sc, oy + (y - cy) * sc, w * sc, h * sc)

# ------------------------------------------------------------------ timeline
class Clip:
    def __init__(self, scene, shot, t0, t1, idx):
        self.scene, self.shot, self.t0, self.t1, self.idx = scene, shot, t0, t1, idx
        self.layout = shot.get('layout', scene.get('layout', 'desktop')) if shot else scene.get('layout')

def build_clips(timing):
    clips = []
    for sc, tm in zip(SCENES, timing['scenes']):
        assert sc['id'] == tm['id']
        shots = sc.get('shots')
        if not shots:
            clips.append(Clip(sc, None, tm['start'], tm['end'], 0)); continue
        tot = sum(s['w'] for s in shots); t = tm['start']
        for i, s in enumerate(shots):
            d = (tm['end'] - tm['start']) * s['w'] / tot
            clips.append(Clip(sc, s, t, t + d, i)); t += d
    return clips

def subtitle_chunks(timing):
    chunks = []
    for sc in timing['scenes']:
        for s in sc['sentences']:
            text, st, du = s['text'], s['start'], s['dur']
            parts = [text]
            if len(text) > 92:
                mid = len(text) // 2
                cands = [i for i, ch in enumerate(text) if ch in ',:;' and 25 < i < len(text) - 20] or [i for i, ch in enumerate(text) if ch == ' ']
                cut = min(cands, key=lambda i: abs(i - mid)) + 1
                parts = [text[:cut].strip(), text[cut:].strip()]
            total = sum(len(p) for p in parts); t = st
            for p in parts:
                d = du * len(p) / total
                chunks.append((t, t + d, p)); t += d
    # extend each chunk slightly but never into the next one
    out = []
    for i, (a, b, p) in enumerate(chunks):
        nxt = chunks[i + 1][0] if i + 1 < len(chunks) else b + 1
        out.append((a, min(b + 0.35, nxt - 0.02), p))
    return out

def fmt_ts(t, sep=','):
    h, rem = divmod(t, 3600); m, s = divmod(rem, 60)
    return f'{int(h):02d}:{int(m):02d}:{int(s):02d}{sep}{int(round((s - int(s)) * 1000)):03d}'.replace(f'{sep}1000', f'{sep}999')

# ------------------------------------------------------------------ renderer
class Renderer:
    def __init__(self, cap, timing):
        self.cap, self.timing = cap, timing
        self.bg = make_background()
        sh, pad, win, url = window_frame()
        base = self.bg.copy()
        over(base, sh, WIN[0] - pad, WIN[1] - pad + 14)
        over(base, win, WIN[0], WIN[1])
        over(base, url, WIN[0] + CW / 2 - url.shape[1] / 2, WIN[1] + (BAR - url.shape[0]) / 2)
        self.desk_base = base
        cm = shape(CW, CH, lambda c: (rrect(c, 0, -20, CW, CH + 20, 16), c.set_source_rgb(1, 1, 1), c.fill()))[..., 3]
        self.content_mask = cm.astype(np.float32)[..., None] / 255
        self.phone, self.phone_mask, self.phone_sh = phone_frame()
        self.phone_mask = self.phone_mask.astype(np.float32)[..., None] / 255
        self.cursor, self.cursor_sh = cursor_img()
        self.clips = build_clips(timing)
        self.subs = subtitle_chunks(timing)
        self.brand_logo = logo(44)
        self.brand_txt = text_rgba('OvaCare AI', 24, 700, INK)
        self.cache = {}

    # -- chrome common to app scenes
    def header(self, frame, clip):
        sc, shot = clip.scene, clip.shot
        x = WIN[0]
        if sc.get('chapter'):
            p = pill(sc['chapter'].upper(), 15, 700, (255, 255, 255), PLUM, 14, 8)
            over(frame, p, x, 38); x += p.shape[1] + 12
        if shot and shot.get('label'):
            p = pill(shot['label'], 24, 700, INK, (255, 255, 255), 18, 8, border=(234, 220, 230))
            over(frame, p, x, 33)
        lx = WIN[0] + CW - self.brand_txt.shape[1] - self.brand_logo.shape[1] - 12
        over(frame, self.brand_logo, lx, 30); over(frame, self.brand_txt, lx + self.brand_logo.shape[1] + 12, 38)

    def subtitles(self, frame, t):
        for a, b, text in self.subs:
            if a <= t < b:
                alpha = min(1, (t - a) / 0.12, (b - t) / 0.12)
                img = self.sub_img(text)
                over(frame, img, W / 2 - img.shape[1] / 2, 1034 - img.shape[0] / 2, alpha)
                return

    @functools.lru_cache(None)
    def sub_img(self, text):
        t = text_rgba(text, 29, 500, (255, 255, 255), 1560, 1.28, 'center')
        w, h = t.shape[1] + 44, t.shape[0] + 14
        bg = shape(w, h, lambda c: (rrect(c, 0, 0, w, h, 14), c.set_source_rgba(*hexrgb((44, 26, 40)), .84), c.fill()))
        over_rgba(bg, t, 22, 9)
        return bg

    # -- per-clip local state
    def keyframe_states(self, clip, shot):
        key = ('cam', id(clip))
        if key in self.cache: return self.cache[key]
        states, prev = [], None
        for tf, target in clip.shot.get('cam', [(0, 'top')]):
            prev = cam_state(shot, target, prev); states.append((tf, prev))
        self.cache[key] = states
        return states

    def camera(self, clip, shot, lt):
        ks = self.keyframe_states(clip, shot)
        dur = clip.t1 - clip.t0
        cur = ks[0][1]
        for i in range(1, len(ks)):
            tf, st = ks[i]
            t_start = tf * dur
            move = min(1.15, max(0.5, (ks[i][0] - ks[i - 1][0]) * dur * 0.8))
            if lt * dur < t_start: break
            p = ease((lt * dur - t_start) / move)
            a = cur
            cur = (a[0] + (st[0] - a[0]) * p, a[1] + (st[1] - a[1]) * p, a[2] + (st[2] - a[2]) * p, math.exp(math.log(a[3]) + (math.log(st[3]) - math.log(a[3])) * p))
        # very slow drift so held frames never look frozen
        return cur

    def desktop(self, clip, t):
        shot_def = clip.shot
        dur = clip.t1 - clip.t0
        lt = (t - clip.t0) / dur
        if 'seq' in shot_def:
            seq = shot_def['seq']; k = min(len(seq) - 1, int(max(0, lt) / 0.8 * len(seq)))
            shot = Shot.get(self.cap, seq[k]); base_shot = Shot.get(self.cap, seq[0])
        else:
            shot = base_shot = Shot.get(self.cap, shot_def['img'])
        st = self.camera(clip, base_shot, max(0, lt))
        key = (shot.meta['name'], tuple(round(v, 2) for v in st))
        if self.cache.get('lastkey') == key:
            content = self.cache['lastcontent']
        else:
            content = render_view(shot, st, CW, CH)
            self.cache['lastkey'], self.cache['lastcontent'] = key, content
        frame = self.desk_base.copy()
        region = frame[CY:CY + CH, CX:CX + CW]
        m = self.content_mask
        region[:] = (content * m + region * (1 - m)).astype(np.uint8)
        # highlights
        for a, b, name in shot_def.get('hl', []):
            if a <= lt <= b:
                bs = box_screen(shot, name, st, CX, CY, CW)
                if bs:
                    al = min(1, (lt - a) * dur / 0.25, (b - lt) * dur / 0.25)
                    x, y, w, h = bs
                    x0, y0 = max(CX + 4, x - 6), max(CY + 4, y - 6)
                    x1, y1 = min(CX + CW - 4, x + w + 6), min(CY + CH - 4, y + h + 6)
                    if x1 - x0 > 20 and y1 - y0 > 16:
                        rg, pad = ring(int(x1 - x0), int(y1 - y0))
                        over(frame, rg, x0 - pad, y0 - pad, al)
        # note callout
        note = shot_def.get('note')
        if note and note[0] <= lt <= note[1]:
            a, b, text, pos = note
            al = min(1, (lt - a) * dur / 0.3, (b - lt) * dur / 0.3)
            p = pill(text, 21, 600, PLUM_DARK, (255, 255, 255), 18, 11, icon=('dot', PLUM, 11), border=(226, 205, 219))
            px = CX + CW - p.shape[1] - 26 + (1 - ease_out(al)) * 30
            over(frame, shadow(p.shape[1], p.shape[0], 20, 16, 0.16, 24), px - 24, CY + 22 - 24 + 6, al)
            over(frame, p, px, CY + 22, al)
        # cursor
        self.draw_cursor(frame, shot, shot_def, st, lt, dur)
        self.header(frame, clip)
        return frame

    def draw_cursor(self, frame, shot, shot_def, st, lt, dur):
        cur = shot_def.get('cur')
        if not cur: return
        pts = []
        for item in cur:
            bs = box_screen(shot, item[1], st, CX, CY, CW)
            if not bs: continue
            x, y, w, h = bs
            pts.append((item[0], x + min(w * 0.5, 120 if w > 300 else w * .5), y + h * 0.5, len(item) > 2 and item[2] == 'click'))
        if not pts: return
        move = 0.75 / dur
        t0, x0, y0, _ = pts[0]
        px, py = x0 + 140, y0 + 110
        pos = (px, py)
        for tf, x, y, click in pts:
            start = max(0, tf - move)
            if lt < start: break
            p = ease((lt - start) / max(1e-3, tf - start)) if tf > start else 1
            pos = (pos[0] + (x - pos[0]) * p, pos[1] + (y - pos[1]) * p)
        # clicks
        scale = 1.0
        for tf, x, y, click in pts:
            if click and tf <= lt <= tf + 0.6 / dur:
                k = (lt - tf) * dur / 0.6
                r = int(10 + 34 * ease_out(k))
                rimg = self.ripple(r)
                over(frame, rimg, x - rimg.shape[1] / 2, y - rimg.shape[0] / 2, 1 - k)
                if k < 0.25: scale = 0.86
        x, y = min(max(pos[0], CX + 4), CX + CW - 10), min(max(pos[1], CY + 4), CY + CH - 10)
        fade = min(1, lt * dur / 0.3)
        over(frame, self.cursor_sh, x - 6 + 3, y - 4 + 4, 0.8 * fade)
        cimg = self.cursor if scale == 1 else cv2.resize(self.cursor, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        over(frame, cimg, x - 4 * scale, y - 3 * scale, fade)

    @functools.lru_cache(None)
    def ripple(self, r):
        s = 2 * r + 8
        return shape(s, s, lambda c: (c.arc(s / 2, s / 2, r, 0, 7), c.set_source_rgba(*hexrgb(PLUM), .55), c.set_line_width(3.5), c.stroke(),
                                      c.arc(s / 2, s / 2, r * .55, 0, 7), c.set_source_rgba(*hexrgb((183, 125, 159)), .25), c.fill()))

    def phones(self, clip, t):
        sd = clip.shot; dur = clip.t1 - clip.t0; lt = (t - clip.t0) / dur
        frame = self.bg.copy()
        imgs = sd['imgs']
        two = len(imgs) == 2
        centers = [1080, 1540] if two else [1380]
        for i, (name, cx) in enumerate(zip(imgs, centers)):
            appear = ease_out((lt * dur - i * 0.35) / 0.6)
            if appear <= 0: continue
            shot = Shot.get(self.cap, name)
            screen = cv2.resize(shot.half, (PSW, PSH), interpolation=cv2.INTER_AREA) if ('ph', name) not in self.cache else self.cache[('ph', name)]
            self.cache[('ph', name)] = screen
            pw, ph = self.phone.shape[1], self.phone.shape[0]
            x, y = cx - pw / 2, 122 + (1 - appear) * 40
            over(frame, self.phone_sh, x - 60, y - 60 + 16, appear)
            over(frame, self.phone, x, y, appear)
            sx, sy = int(x + BEZ), int(y + BEZ)
            region = frame[sy:sy + PSH, sx:sx + PSW]
            m = self.phone_mask * appear
            region[:] = (screen * m + region * (1 - m)).astype(np.uint8)
            for tf, idx, bname in sd.get('touch', []):
                if idx == i and tf <= lt:
                    b = shot.boxes.get(bname)
                    if b:
                        k = min(1, (lt - tf) * dur / 0.5)
                        bx, by, bw, bh = [v * PSW / shot.vw for v in b['r']]
                        rimg = self.ripple(int(14 + 20 * ease_out(k)))
                        over(frame, rimg, sx + bx + bw / 2 - rimg.shape[1] / 2, sy + min(by + bh / 2, PSH - 60) - rimg.shape[0] / 2, 1 - k)
        # side text
        title, bullets = sd.get('side', ('', []))
        left = 250 if two else 330
        a = ease_out(lt * dur / 0.6)
        tt = text_rgba(title, 54, 700, INK, 560)
        over(frame, tt, left - (1 - a) * 30, 300, a)
        y = 300 + tt.shape[0] + 26
        for j, b in enumerate(bullets):
            ab = ease_out((lt * dur - 0.4 - j * 0.35) / 0.5)
            ic = check_icon(36); bt = text_rgba(b, 30, 500, MUTED, 520)
            over(frame, ic, left, y + 2, ab); over(frame, bt, left + 52 - (1 - ab) * 20, y, ab)
            y += max(bt.shape[0], 40) + 22
        self.header(frame, clip)
        return frame

    # -- title layouts
    def problem(self, clip, t):
        frame = self.bg.copy(); lt = t - clip.t0
        sents = self.timing['scenes'][0]['sentences']
        a = ease_out(lt / 0.8)
        eb = pill('MENSTRUAL & HORMONAL HEALTH IN BANGLADESH', 18, 700, (255, 255, 255), PLUM, 18, 10)
        over(frame, eb, W / 2 - eb.shape[1] / 2, 250 - (1 - a) * 20, a)
        head = text_rgba('Hard to track. Harder to understand.', 72, 700, INK, 1500, 1.15, 'center')
        over(frame, head, W / 2 - head.shape[1] / 2, 320 - (1 - a) * 20, a)
        items = [('Scattered period notes', 'Dates and symptoms in many places'), ('Unfamiliar lab reports', 'Terms and ranges that are hard to read'), ('Years to recognise PCOS', 'Patterns noticed late, if at all')]
        s2 = sents[1]['start'] - clip.t0
        cw, ch = 470, 250
        for i, (tt, sub) in enumerate(items):
            ai = ease_out((lt - (s2 + i * 1.6)) / 0.6)
            if ai <= 0: continue
            x = W / 2 - (3 * cw + 2 * 36) / 2 + i * (cw + 36); y = 520 + (1 - ai) * 30
            over(frame, shadow(cw, ch, 22, 24, 0.12, 40), x - 40, y - 40 + 10, ai)
            over(frame, card(cw, ch), x, y, ai)
            num = text_rgba(f'0{i + 1}', 26, 800, (183, 125, 159))
            over(frame, num, x + 34, y + 30, ai)
            ti = text_rgba(tt, 34, 700, INK, cw - 68)
            over(frame, ti, x + 34, y + 72, ai)
            over(frame, text_rgba(sub, 23, 400, MUTED, cw - 68), x + 34, y + 72 + ti.shape[0] + 4, ai)
        return frame

    def brand(self, clip, t):
        frame = self.bg.copy(); lt = t - clip.t0; dur = clip.t1 - clip.t0
        a = ease_out(lt / 0.9)
        lg = logo(150)
        over(frame, lg, W / 2 - 75, 250 - (1 - a) * 30, a)
        name = text_rgba('OvaCare AI', 104, 800, INK)
        over(frame, name, W / 2 - name.shape[1] / 2, 430 - (1 - a) * 20, a)
        tag = text_rgba('A connected women’s health companion', 40, 500, PLUM, None)
        a2 = ease_out((lt - 0.5) / 0.8)
        over(frame, tag, W / 2 - tag.shape[1] / 2, 570, a2)
        langs = ['English', 'বাংলা', 'Banglish']
        a3 = ease_out((lt - 1.1) / 0.8)
        ps = [pill(l, 24, 600, PLUM_DARK, (255, 255, 255), 20, 10, border=(226, 205, 219)) for l in langs]
        tw = sum(p.shape[1] for p in ps) + 16 * 2; x = W / 2 - tw / 2
        for p in ps:
            over(frame, p, x, 660, a3); x += p.shape[1] + 16
        s2 = self.timing['scenes'][1]['sentences'][1]['start'] - clip.t0
        a4 = ease_out((lt - s2) / 0.6)
        meet = pill(f'Meet {PERSON} · fictional user', 24, 600, (255, 255, 255), PLUM, 22, 12, icon=('dot', (255, 255, 255), 10))
        over(frame, meet, W / 2 - meet.shape[1] / 2, 770 + (1 - a4) * 20, a4)
        return frame

    def closing(self, clip, t):
        frame = self.bg.copy(); lt = t - clip.t0
        a = ease_out(lt / 0.9)
        lg = logo(120); over(frame, lg, 250, 230 - (1 - a) * 20, a)
        over(frame, text_rgba('OvaCare AI', 92, 800, INK), 250, 380 - (1 - a) * 20, a)
        lines = ['Understand your body.', 'Prepare better conversations with clinicians.', 'Act earlier.']
        y = 510
        for i, l in enumerate(lines):
            ai = ease_out((lt - 0.6 - i * 0.55) / 0.6)
            im = text_rgba(l, 40, 600 if i != 1 else 500, PLUM if i != 1 else INK, 900)
            over(frame, im, 250 + (1 - ai) * 20, y, ai); y += im.shape[0] + 8
        s2 = self.timing['scenes'][-1]['sentences'][1]['start'] - clip.t0
        a2 = ease_out((lt - s2 + 0.4) / 0.7)
        team = text_rgba('Team PandaBloom · Aethermind 2026 National Innovation Challenge', 26, 600, INK, 900)
        over(frame, team, 250, 740, a2)
        disc = text_rgba('Educational support, not a diagnosis. All people and records shown are fictional.', 21, 400, MUTED, 900)
        over(frame, disc, 250, 790, a2)
        # QR card
        qr = self.cache.get('qr')
        if qr is None:
            import qrcode
            q = qrcode.QRCode(border=1, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
            q.add_data('https://ovacare-ai-bd.vercel.app/live.html'); q.make()
            im = q.make_image(fill_color=(86, 48, 71), back_color=(255, 255, 255)).convert('RGB').resize((300, 300), Image.NEAREST)
            qr = self.cache['qr'] = np.dstack([np.array(im), np.full((300, 300), 255, np.uint8)])
        cx, cy, cw, ch = 1260, 260, 420, 560
        a3 = ease_out((lt - 0.8) / 0.8)
        over(frame, shadow(cw, ch, 26, 30, 0.16, 50), cx - 50, cy - 50 + 14, a3)
        over(frame, card(cw, ch, 28), cx, cy + (1 - a3) * 30, a3)
        over(frame, qr, cx + 60, cy + 60 + (1 - a3) * 30, a3)
        u = text_rgba('ovacare-ai-bd.vercel.app', 27, 700, PLUM_DARK)
        over(frame, u, cx + cw / 2 - u.shape[1] / 2, cy + 390 + (1 - a3) * 30, a3)
        h2 = text_rgba('Help & user guide inside the app', 21, 500, MUTED)
        over(frame, h2, cx + cw / 2 - h2.shape[1] / 2, cy + 440 + (1 - a3) * 30, a3)
        h3 = text_rgba('Try the demo · no account needed', 21, 600, PLUM)
        over(frame, h3, cx + cw / 2 - h3.shape[1] / 2, cy + 476 + (1 - a3) * 30, a3)
        # final fade to background
        end = clip.t1 - t
        if end < 0.8:
            frame = cv2.addWeighted(frame, end / 0.8, self.bg, 1 - end / 0.8, 0)
        return frame

    def clip_frame(self, clip, t):
        lay = clip.layout
        if lay == 'problem': return self.problem(clip, t)
        if lay == 'brand': return self.brand(clip, t)
        if lay == 'closing': return self.closing(clip, t)
        if lay in ('phone', 'phones2'): return self.phones(clip, t)
        return self.desktop(clip, t)

    def frame(self, t):
        idx = 0
        for i, c in enumerate(self.clips):
            if c.t0 <= t: idx = i
        clip = self.clips[idx]
        f = self.clip_frame(clip, t)
        if idx > 0 and t < clip.t0 + XF:
            prev = self.clips[idx - 1]
            g = self.clip_frame(prev, min(t, prev.t1 + XF))
            a = ease((t - clip.t0) / XF)
            f = cv2.addWeighted(f, a, g, 1 - a, 0)
        if t < 0.5:
            f = cv2.addWeighted(f, t / 0.5, np.zeros_like(f), 1 - t / 0.5, 0)
        self.subtitles(f, t)
        return f

def write_subs(chunks, out):
    with open(os.path.join(out, 'ovacare-walkthrough.en.srt'), 'w', encoding='utf-8') as s:
        for i, (a, b, p) in enumerate(chunks, 1):
            s.write(f'{i}\n{fmt_ts(a)} --> {fmt_ts(b)}\n{p}\n\n')
    with open(os.path.join(out, 'ovacare-walkthrough.en.vtt'), 'w', encoding='utf-8') as v:
        v.write('WEBVTT\n\n')
        for i, (a, b, p) in enumerate(chunks, 1):
            v.write(f'{i}\n{fmt_ts(a, ".")} --> {fmt_ts(b, ".")}\n{p}\n\n')

def write_script(timing, out):
    lines = ['# OvaCare AI — product walkthrough narration', '', 'Voice: Kokoro v1.0 (af_heart), English. Duration ' + f"{timing['total']:.0f} s." , '',
             'Subtitle text is shown first; where the spoken text differs (acronyms and numbers written out for the voice), it follows in italics.', '']
    for sc, tm in zip(SCENES, timing['scenes']):
        title = sc.get('chapter') or {'opening': 'Opening', 'intro': 'Introducing OvaCare', 'closing': 'Closing'}.get(sc['id'], sc['id'])
        labels = ' · '.join(dict.fromkeys(s.get('label', '') for s in sc.get('shots', []) if s.get('label')))
        lines.append(f"## {fmt_ts(tm['start'], '.')[3:8]} — {title}" + (f' ({labels})' if labels else ''))
        lines.append('')
        for s in tm['sentences']:
            lines.append(s['text'])
            if s['spoken'] != s['text']: lines.append(f"*Spoken: {s['spoken']}*")
            lines.append('')
    open(os.path.join(out, 'ovacare-walkthrough-narration.md'), 'w', encoding='utf-8').write('\n'.join(lines))

def thumbnail(r, out):
    frame = r.bg.copy()
    home = Shot.get(r.cap, 'home'); st = (0.0, home.vw / 2, home.vh / 2, 1.0)
    w, h = 1100, 619
    content = render_view(home, st, w, h)
    x, y = 770, 250
    over(frame, shadow(w, h, 18, 40, 0.25, 60), x - 60, y - 60 + 16)
    frm = shape(w, h + 30, lambda c: (rrect(c, 0, 0, w, h + 30, 16), c.set_source_rgb(1, 1, 1), c.fill()))
    over(frame, frm, x, y - 30)
    frame[y:y + h, x:x + w] = content
    ph = Shot.get(r.cap, 'm-home')
    screen = cv2.resize(ph.half, (PSW, PSH), interpolation=cv2.INTER_AREA)
    px, py = 660, 222
    over(frame, r.phone_sh, px - 60, py - 60 + 16); over(frame, r.phone, px, py)
    reg = frame[py + BEZ:py + BEZ + PSH, px + BEZ:px + BEZ + PSW]
    reg[:] = (screen * r.phone_mask + reg * (1 - r.phone_mask)).astype(np.uint8)
    # fade the right edge region under the title area for legibility
    over(frame, logo(96), 110, 110)
    over(frame, text_rgba('OvaCare AI', 96, 800, INK), 110, 230)
    over(frame, text_rgba('Product walkthrough', 52, 700, PLUM), 110, 350)
    over(frame, pill('3-minute guide · English captions', 24, 600, (255, 255, 255), PLUM, 20, 11), 110, 440)
    over(frame, text_rgba('Cycle tracking · Verified reports · AI Guide · Doctor Visit Summary', 24, 500, MUTED, 520), 110, 520)
    over(frame, text_rgba('Team PandaBloom', 26, 700, INK), 110, 960)
    cv2.imwrite(os.path.join(out, 'ovacare-walkthrough-thumbnail.jpg'), cv2.cvtColor(frame, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 92])
    small = cv2.resize(frame, (1280, 720), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(out, 'ovacare-walkthrough-poster.jpg'), cv2.cvtColor(small, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 86])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cap'); ap.add_argument('work'); ap.add_argument('out')
    ap.add_argument('--preview', default=''); ap.add_argument('--fps', type=int, default=30)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    timing = json.load(open(os.path.join(a.work, 'timing.json')))
    r = Renderer(a.cap, timing)
    if a.preview:
        for t in [float(x) for x in a.preview.split(',')]:
            cv2.imwrite(os.path.join(a.out, f'preview-{t:07.2f}.jpg'), cv2.cvtColor(r.frame(t), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 90])
        return
    write_subs(r.subs, a.out); write_script(timing, a.out); thumbnail(r, a.out)
    total = timing['total']; n = int(math.ceil(total * a.fps))
    out_mp4 = os.path.join(a.out, 'ovacare-walkthrough.mp4')
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(a.fps), '-i', '-',
           '-i', os.path.join(a.work, 'mix.wav'), '-i', os.path.join(a.out, 'ovacare-walkthrough.en.srt'),
           '-map', '0:v', '-map', '1:a', '-map', '2:s',
           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'animation',
           '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
           '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', '-metadata:s:a:0', 'language=eng',
           '-metadata', 'title=OvaCare AI — product walkthrough', '-metadata', 'artist=Team PandaBloom',
           '-movflags', '+faststart', '-t', f'{total:.3f}', out_mp4]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    import time; t0 = time.time()
    for i in range(n):
        p.stdin.write(r.frame(i / a.fps).tobytes())
        if i % 300 == 0: print(f'frame {i}/{n} {time.time() - t0:.0f}s', flush=True)
    p.stdin.close(); p.wait()
    print('wrote', out_mp4, round(time.time() - t0), 's')

if __name__ == '__main__':
    main()
