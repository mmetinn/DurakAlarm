from PIL import Image, ImageDraw, ImageFont
import math

W, H = 1024, 500
img = Image.new("RGB", (W, H), (13, 17, 23))  # #0d1117
draw = ImageDraw.Draw(img)

CRIMSON  = (139, 0, 51)
BLUE     = (88, 166, 255)   # #58a6ff
WHITE    = (255, 255, 255)
GRAY     = (139, 148, 158)  # textMuted
DARK2    = (22, 27, 34)     # bgCard

# ── Subtle grid / map dots background ────────────────────
for x in range(0, W, 36):
    for y in range(0, H, 36):
        dist = math.hypot(x - W*0.72, y - H*0.5)
        alpha = max(0, 1 - dist / 380)
        c = int(30 * alpha)
        if c > 4:
            draw.ellipse([x-1, y-1, x+1, y+1], fill=(c, c+5, c+10))

# ── Glow behind icon ──────────────────────────────────────
glow_cx, glow_cy = 780, 250
for r in range(220, 0, -4):
    alpha = int(18 * (1 - r/220))
    c = (max(0,BLUE[0]-80+alpha), max(0,BLUE[1]-40+alpha), BLUE[2])
    draw.ellipse([glow_cx-r, glow_cy-r, glow_cx+r, glow_cy+r],
                 fill=(13+alpha//6, 17+alpha//6, 23+alpha//4))

# ── Mini icon on right side ───────────────────────────────
def bz(p0,p1,p2,p3,t):
    return (
        (1-t)**3*p0[0]+3*(1-t)**2*t*p1[0]+3*(1-t)*t**2*p2[0]+t**3*p3[0],
        (1-t)**3*p0[1]+3*(1-t)**2*t*p1[1]+3*(1-t)*t**2*p2[1]+t**3*p3[1])

def bz_norm(p0,p1,p2,p3,t):
    dx=3*(1-t)**2*(p1[0]-p0[0])+6*(1-t)*t*(p2[0]-p1[0])+3*t**2*(p3[0]-p2[0])
    dy=3*(1-t)**2*(p1[1]-p0[1])+6*(1-t)*t*(p2[1]-p1[1])+3*t**2*(p3[1]-p2[1])
    L=math.hypot(dx,dy) or 1
    return -dy/L, dx/L

def road_polygon(p0,p1,p2,p3,hw,steps=80):
    left,right=[],[]
    for i in range(steps+1):
        t=i/steps
        cx,cy=bz(p0,p1,p2,p3,t)
        nx,ny=bz_norm(p0,p1,p2,p3,t)
        left.append((cx+nx*hw,cy+ny*hw))
        right.append((cx-nx*hw,cy-ny*hw))
    return left+list(reversed(right))

ox, oy = 680, 110   # icon origin offset
sc = 0.55           # scale

def s(x, y): return (ox + x*sc, oy + y*sc)
def sp(pts): return [s(x,y) for x,y in pts]

# Road
p0=(270,460); p1=(240,310); p2=(370,240); p3=(460,80)
hw=40
poly=road_polygon(p0,p1,p2,p3,hw)
draw.polygon(sp(poly), fill=CRIMSON)
for tp in [0,1]:
    cx,cy=bz(p0,p1,p2,p3,tp)
    r=int(hw*sc)
    px,py=s(cx,cy)
    draw.ellipse([px-r,py-r,px+r,py+r],fill=CRIMSON)
for ct in [0.10,0.28,0.46,0.64,0.82]:
    pts=[bz(p0,p1,p2,p3,ct+0.07*k/8) for k in range(9)]
    for k in range(len(pts)-1):
        draw.line([s(*pts[k]),s(*pts[k+1])],fill=WHITE,width=8)

# Pin
pcx,pcy=168,196; PR=108; wr=54; dr=28
tip=(pcx,pcy+PR+95)
draw.ellipse([*s(pcx-PR,pcy-PR),*s(pcx+PR,pcy+PR)],fill=CRIMSON)
draw.polygon([s(pcx-36,pcy+75),s(pcx+36,pcy+75),s(*tip)],fill=CRIMSON)
draw.ellipse([*s(pcx-wr,pcy-wr),*s(pcx+wr,pcy+wr)],fill=WHITE)
draw.ellipse([*s(pcx-dr,pcy-dr),*s(pcx+dr,pcy+dr)],fill=CRIMSON)

# ── Vertical separator line ───────────────────────────────
for y in range(80, 420):
    alpha = 1 - abs(y - 250) / 200
    c = int(48 * alpha)
    draw.point((580, y), fill=(c, c+5, c+10))

# ── Text ──────────────────────────────────────────────────
try:
    font_title = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 72)
    font_sub   = ImageFont.truetype("C:/Windows/Fonts/arial.ttf",   32)
    font_tag   = ImageFont.truetype("C:/Windows/Fonts/arial.ttf",   26)
except:
    font_title = ImageFont.load_default()
    font_sub   = font_title
    font_tag   = font_title

# App name
draw.text((72, 140), "Konum", font=font_title, fill=WHITE)
draw.text((72, 218), "Uyarısı", font=font_title, fill=BLUE)

# Tagline
draw.text((74, 312), "Durağına yaklaştığında seni uyarır.", font=font_sub, fill=GRAY)

# Feature bullets
bullets = [
    "—  Arka planda konum takibi",
    "—  Sesli alarm & titreşim",
    "—  Harita üzerinde nokta seçimi",
]
for i, b in enumerate(bullets):
    draw.text((76, 368 + i*32), b, font=font_tag, fill=(180, 190, 200))

img.save("feature_graphic.png")
print("Saved feature_graphic.png")
