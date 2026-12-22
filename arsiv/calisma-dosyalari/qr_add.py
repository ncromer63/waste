import sys
from pptx import Presentation
from pptx.util import Emu
src = r"C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v3(guncel).pptx"
out = r"C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v4_QR.pptx"
qr = r"C:\Users\omerncr\AppData\Local\Temp\claude\9496110153c72608\c6b099b0-c40c-4f6e-b699-476f35be5d2c\images\2.jpg"
p = Presentation(src)
s = p.slides[len(p.slides) - 1]
W, H = p.slide_width, p.slide_height
h = int(H * 0.62)
w = int(h * 1080 / 1350)
left = W - w - int(W * 0.04)
top = int((H - h) / 2)
s.shapes.add_picture(qr, left, top, w, h)
p.save(out)
print("slides", len(p.slides), "ok", out)
