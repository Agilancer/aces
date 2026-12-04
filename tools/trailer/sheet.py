import sys, glob, os
from PIL import Image, ImageDraw
d=sys.argv[1]; out=sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 8; tw=int(sys.argv[4]) if len(sys.argv)>4 else 180
fs=sorted(glob.glob(d+'/*.png'))+sorted(glob.glob(d+'/*.jpg'))
th=tw*16//9; rows=(len(fs)+cols-1)//cols
o=Image.new('RGB',(cols*tw,rows*(th+18)),(30,30,30)); dr=ImageDraw.Draw(o)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB').resize((tw,th)); x=(i%cols)*tw; y=(i//cols)*(th+18)
    o.paste(im,(x,y+18)); n=int(os.path.basename(f).split('.')[0]); dr.text((x+3,y+3),f'{n/30:.2f}s',fill=(255,255,0))
o.save(out,quality=88)
