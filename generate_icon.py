from PIL import Image, ImageDraw
import math

SIZE = 512
img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

CRIMSON = (139, 0, 51, 255)
WHITE   = (255, 255, 255, 255)

# ── Background ────────────────────────────────────────────
def rounded_rect(draw, x0, y0, x1, y1, r, fill):
    draw.rectangle([x0+r, y0, x1-r, y1], fill=fill)
    draw.rectangle([x0, y0+r, x1, y1-r], fill=fill)
    for ex, ey in [(x0,y0),(x1-2*r,y0),(x0,y1-2*r),(x1-2*r,y1-2*r)]:
        draw.ellipse([ex, ey, ex+2*r, ey+2*r], fill=fill)

rounded_rect(draw, 0, 0, SIZE, SIZE, 80, (255,255,255,255))

# ── Bezier helpers ────────────────────────────────────────
def bz(p0,p1,p2,p3,t):
    return (
        (1-t)**3*p0[0]+3*(1-t)**2*t*p1[0]+3*(1-t)*t**2*p2[0]+t**3*p3[0],
        (1-t)**3*p0[1]+3*(1-t)**2*t*p1[1]+3*(1-t)*t**2*p2[1]+t**3*p3[1])

def bz_norm(p0,p1,p2,p3,t):
    dx=3*(1-t)**2*(p1[0]-p0[0])+6*(1-t)*t*(p2[0]-p1[0])+3*t**2*(p3[0]-p2[0])
    dy=3*(1-t)**2*(p1[1]-p0[1])+6*(1-t)*t*(p2[1]-p1[1])+3*t**2*(p3[1]-p2[1])
    L=math.hypot(dx,dy) or 1
    return -dy/L, dx/L  # left normal

def road_polygon(p0,p1,p2,p3, hw, steps=80):
    left, right = [], []
    for i in range(steps+1):
        t=i/steps
        cx,cy=bz(p0,p1,p2,p3,t)
        nx,ny=bz_norm(p0,p1,p2,p3,t)
        left.append((cx+nx*hw, cy+ny*hw))
        right.append((cx-nx*hw, cy-ny*hw))
    return left + list(reversed(right))

# ── Road (drawn first so pin is on top) ───────────────────
# Starts bottom-center, curves up-right like reference image
p0=(270,460); p1=(240,310); p2=(370,240); p3=(460, 80)
hw=40  # half-width of road

poly=road_polygon(p0,p1,p2,p3,hw)
draw.polygon(poly, fill=CRIMSON)
# round caps
for tp, r in [(0,hw),(1,hw)]:
    cx,cy=bz(p0,p1,p2,p3,tp)
    draw.ellipse([cx-r,cy-r,cx+r,cy+r],fill=CRIMSON)

# Road dashes — 5 spaced along centerline
for ct in [0.10, 0.28, 0.46, 0.64, 0.82]:
    pts=[bz(p0,p1,p2,p3,ct+0.07*k/8) for k in range(9)]
    for k in range(len(pts)-1):
        draw.line([pts[k],pts[k+1]],fill=WHITE,width=14)

# ── Location pin (teardrop) ───────────────────────────────
# Pin circle center + tip
pcx, pcy = 168, 196
PR = 108   # outer radius
# Teardrop: arc from ~30° to ~150° on bottom, then two lines to tip
tip = (pcx, pcy + PR + 95)

def arc_pts(cx, cy, r, a0, a1, steps=60):
    pts=[]
    for i in range(steps+1):
        a=math.radians(a0+(a1-a0)*i/steps)
        pts.append((cx+r*math.sin(a), cy-r*math.cos(a)))
    return pts

# Full circle + triangle tip
draw.ellipse([pcx-PR, pcy-PR, pcx+PR, pcy+PR], fill=CRIMSON)
draw.polygon([(pcx-36, pcy+75),(pcx+36, pcy+75), tip], fill=CRIMSON)

# White ring
wr=54
draw.ellipse([pcx-wr,pcy-wr,pcx+wr,pcy+wr],fill=WHITE)
# Inner dot
dr=28
draw.ellipse([pcx-dr,pcy-dr,pcx+dr,pcy+dr],fill=CRIMSON)

img.save("play_store_icon.png")
print("Saved")
