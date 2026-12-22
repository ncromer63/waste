import zipfile, re, shutil, sys
src = r"C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v3(guncel).pptx"
out = r"C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v4_QR.pptx"
qr = r"C:\Users\omerncr\AppData\Local\Temp\claude\9496110153c72608\c6b099b0-c40c-4f6e-b699-476f35be5d2c\images\2.jpg"
zin = zipfile.ZipFile(src)
files = {n: zin.read(n) for n in zin.namelist()}
pres = files['ppt/presentation.xml'].decode('utf-8')
cx, cy = map(int, re.search(r'<p:sldSz cx="(\d+)" cy="(\d+)"', pres).groups())
rids = re.findall(r'<p:sldId [^>]*r:id="(rId\d+)"', pres)
prels = files['ppt/_rels/presentation.xml.rels'].decode('utf-8')
last_rid = rids[-1]
target = re.search(r'Id="%s"[^>]*Target="([^"]+)"' % last_rid, prels) or re.search(r'Target="([^"]+)"[^>]*Id="%s"' % last_rid, prels)
slide = 'ppt/' + target.group(1).lstrip('/').replace('ppt/', '')
relp = slide.replace('slides/', 'slides/_rels/') + '.rels'
files['ppt/media/qr_teslim.jpg'] = open(qr, 'rb').read()
rels = files[relp].decode('utf-8')
rels = rels.replace('</Relationships>', '<Relationship Id="rIdQR1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/qr_teslim.jpg"/></Relationships>')
files[relp] = rels.encode('utf-8')
h = int(cy * 0.74); w = int(h * 1080 / 1350)
x = cx - w - int(cx * 0.05); y = int((cy - h) / 2)
pic = ('<p:pic><p:nvPicPr><p:cNvPr id="9901" name="QR Teslim" descr="WASTE uygulamasini telefonla acmak icin QR kodu"/>'
       '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>'
       '<p:blipFill><a:blip r:embed="rIdQR1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>'
       '<p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom></p:spPr></p:pic>') % (x, y, w, h)
sx = files[slide].decode('utf-8')
i = sx.rindex('</p:spTree>')
files[slide] = (sx[:i] + pic + sx[i:]).encode('utf-8')
ct = files['[Content_Types].xml'].decode('utf-8')
if 'Extension="jpg"' not in ct:
    ct = ct.replace('<Types ', '<Types ', 1).replace('</Types>', '<Default Extension="jpg" ContentType="image/jpeg"/></Types>')
    files['[Content_Types].xml'] = ct.encode('utf-8')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for n in zin.namelist():
        z.writestr(n, files[n])
    z.writestr('ppt/media/qr_teslim.jpg', files['ppt/media/qr_teslim.jpg'])
print(slide, cx, cy, x, y, w, h)
