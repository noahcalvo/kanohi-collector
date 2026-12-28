import sys,json,math,base64
from PIL import Image
S=sys.argv[1]
im=Image.open('public/masks/1.png').convert('RGBA').resize((32,32),0);p=im.load()
order=[70,115,171,212,232,255]
old=[''.join(str(order.index(p[x,y][0])) if p[x,y][3] else '.' for x in range(32)) for y in range(32)]
# Touch-up: the original pixels in 7 tones, then light from the upper right like the other drawings.
g=[list(r.translate(str.maketrans('012345','013455'))) for r in old]
def put_(y,xs,t,only=None):
    for x in xs:
        if g[y][x]!='.' and (only is None or g[y][x] in only): g[y][x]=t
# one clean highlight on the dome in place of the blotch
for y in range(5,10): put_(y,range(12,21),'4','5')
put_(6,range(18,23),'5');put_(7,range(17,24),'5');put_(8,range(19,24),'5');put_(7,range(20,23),'6')
# far edge in shade, near edge lit
for y in range(0,16):
    xs=[x for x in range(32) if g[y][x]!='.']
    n=2 if 4<=y<=9 else 1
    put_(y,xs[:n],'3','4');put_(y,xs[-1:],'5','4')
put_(5,range(12,20),'5','4')                    # lip under the slot
put_(9,range(5,10),'3','4');put_(9,range(22,26),'3','4')   # brow casts onto the eyes
put_(12,range(13,19),'2','3')                   # crease between the eyes
put_(13,range(14,18),'5');put_(14,(15,16),'5')  # bridge of the nose
for y in range(17,28):                          # hollow of the mouthpiece
    xs=[x for x in range(11,21) if g[y][x]=='1']
    if y<=19: put_(y,xs,'0')
    elif y>=24: put_(y,xs[-3:],'2')
    elif xs: put_(y,xs[-2:],'2'); put_(y,xs[:1],'0')
for y,xs in((16,range(16,20)),(17,range(18,20)),(18,(19,20)),(19,(19,)),(20,(19,)),(26,(12,13)),(27,(12,13,14))): put_(y,xs,'6','5')
for y in(18,19,20,21,22,23,24,25): put_(y,(9,10),'3','45')
put_(29,range(8,24),'1','0');put_(28,range(10,22),'1','0')
new=[''.join(r) for r in g]
def depth(x,y):
    u=(x-15.5)/16.5;v=(y-13)/20
    z=12*math.sqrt(max(0,1-u*u*.93))-5*v*v
    c=abs(x-15.5)
    t=new[y][x]
    if y in(8,9) and c<12: z+=.9                       # brow stands proud of the eyes
    e=((x-15.5)/7)**2+((y-21.5)/8.5)**2                # mouthpiece dome
    z+=4.2*max(0,1-e)**.55
    if 11<=y<=16 and c<3.5: z+=(y-10)*.32              # nose bridge runs down into it
    if t in'012' and 17<y<28 and c<5: z-=3.4           # hollow
    elif t=='0': z-=1.1                                # drawn lines are grooves
    if y>=28 and c<9: z-=1.4                           # under the chin
    if c>13.6: z+=.7                                   # cheek flanges
    return max(0,round(z*2))
d=[''.join('.' if new[y][x]=='.' else '0123456789abcdefghijklmnopqrstuvwxyz'[min(35,depth(x,y))] for x in range(32)) for y in range(32)]
b64=lambda f:'data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
json.dump(dict(old=old,tone=new,depth=d,top=b64('public/pack/pack-top.png'),bottom=b64('public/pack/pack-bottom.png')),open(S+'/demo/data.json','w'))
hx=lambda s:tuple(int(s[j:j+2],16) for j in(0,2,4))
R=[hx(c) for c in['3a0716','6e0b1c','a5101c','c9151a','e3201b','ff5a3c','ffb08a']]
W=Image.new('RGB',(1000,340),(238,242,248))
def put(rows,f,ox):
    q=Image.new('RGBA',(32,32))
    for y in range(32):
        for x in range(32):
            if rows[y][x]!='.': q.putpixel((x,y),f(rows[y][x])+(255,))
    q=q.resize((320,320),0);W.paste(q,(ox,10),q)
put(old,lambda t:(order[int(t)],0,0),5)
put(new,lambda t:R[int(t)],335)
put(d,lambda t:(int(t,36)*7,)*3,670)
W.save(S+'/demo/hau.png')
