"""mini.py video t linea1 linea2 salida [y]: miniatura 1280x720 desde un fotograma del Short."""
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
v, t, l1, l2, out = sys.argv[1:6]; y = int(sys.argv[6]) if len(sys.argv) > 6 else 600
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-ss', t, '-i', v, '-frames:v', '1', '/tmp/_mini_f.png'])
im = Image.open('/tmp/_mini_f.png').convert('RGB')  # 1080x1920
fondo = im.resize((1280, 2276)).crop((0, 700, 1280, 1420)).filter(ImageFilter.GaussianBlur(30))
rec = im.crop((0, y, 1080, y + 1080)).resize((720, 720))
fondo.paste(rec, (560, 0))
d = ImageDraw.Draw(fondo)
F = __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__))), 'rpg/page/fonts/Montserrat.ttf')
def linea(s, yy, px, col):
    f = ImageFont.truetype(F, px); f.set_variation_by_axes([900])
    w = d.textlength(s, font=f)
    while w > 560 and px > 40: px -= 4; f = ImageFont.truetype(F, px); f.set_variation_by_axes([900]); w = d.textlength(s, font=f)
    d.text((290 - w / 2, yy), s, font=f, fill=col, stroke_width=max(6, px // 9), stroke_fill='#1a1230')
linea(l1, 200, 110, '#ffffff'); linea(l2, 360, 110, '#ffe14d')
fondo.save(out, quality=90)
print(out)
