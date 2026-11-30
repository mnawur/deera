# أدوات استخراج الوسائط من الكتاب
import pymupdf, sys, os
from PIL import Image
D=pymupdf.open('/home/user/work/book.pdf')
OUT='/home/user/work/deera/public/media'
def save(im, rel, maxw=1600, q=82):
    p=os.path.join(OUT,rel); os.makedirs(os.path.dirname(p),exist_ok=True)
    if im.mode!='RGB': im=im.convert('RGB')
    if im.width>maxw: im=im.resize((maxw,int(im.height*maxw/im.width)),Image.LANCZOS)
    im.save(p,'JPEG',quality=q,optimize=True,progressive=True); return p
def page_img(printed, dpi=200, clip=None):
    p=D[printed]  # pdf index = printed (since pdf page = printed+1, index = printed)
    if clip: clip=pymupdf.Rect(*clip)
    pix=p.get_pixmap(dpi=dpi,clip=clip)
    return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
def raw(printed, i=0):
    p=D[printed]; xs=[x for x in p.get_images(full=True)]
    xs=sorted(xs,key=lambda x:-x[2]*x[3])
    pix=pymupdf.Pixmap(D,xs[i][0])
    if pix.n-pix.alpha>=4: pix=pymupdf.Pixmap(pymupdf.csRGB,pix)
    return Image.frombytes('RGB' if pix.n==3 else 'RGBA',(pix.width,pix.height),pix.samples)
def crop_frac(im,x0,y0,x1,y1):
    W,H=im.size; return im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
def split(im,n,pad=0.0,rtl=True):
    W,H=im.size; parts=[]
    for k in range(n):
        a=int(W*k/n); b=int(W*(k+1)/n); parts.append(im.crop((a,0,b,H)))
    return parts[::-1] if rtl else parts  # first = rightmost
def crop_file(fn): return Image.open('/home/user/work/crops/'+fn)
