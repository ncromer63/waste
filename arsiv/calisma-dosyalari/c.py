def h(x): return tuple(int(x[i:i+2],16) for i in (1,3,5))
def mix(fg,bg,a): return tuple(a*f+(1-a)*b for f,b in zip(fg,bg))
def L(c):
    r=[]
    for v in c:
        v/=255; r.append(v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4)
    return .2126*r[0]+.7152*r[1]+.0722*r[2]
def cr(a,b):
    la,lb=L(a),L(b); 
    if la<lb: la,lb=lb,la
    return (la+.05)/(lb+.05)
ink=h('#2E3A3F');W=h('#FFFFFF');can=h('#FAFCF8');sup=h('#F0F6EA');brand=h('#0F5D3A');acc=h('#7CC242');dan=h('#DC2626')
for a in (.65,.7,.75,.8):
    for n,bg in(('white',W),('support',sup)):
        print('ink/%d on %s'%(a*100,n),round(cr(mix(ink,bg,a),bg),2))
print('brand on support',round(cr(brand,sup),2))
print('white on danger',round(cr(W,dan),2),'danger on white',round(cr(dan,W),2))
print('danger on danger/5 bg',round(cr(dan,mix(dan,W,.05)),2))
print('accent on white',round(cr(acc,W),2),'white on accent',round(cr(W,acc),2))
print('ink/70 on ink/5',round(cr(mix(ink,mix(ink,W,.05),.7),mix(ink,W,.05)),2))
print('white on brand disabled opacity50 approx',round(cr(W,mix(brand,W,.5)),2))
print('white/85 on brand',round(cr(mix(W,brand,.85),brand),2))
