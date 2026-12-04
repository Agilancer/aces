import numpy as np, subprocess, json, wave
SR=48000
import sys
# the song, from a VECTORCLAD checkout: python3 music_edit.py /path/to/vectorclad
src=sys.argv[1]+'/audio/music/oh-no-robot-insects.mp3'
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
x=np.frombuffer(raw,dtype=np.float32).reshape(-1,2).copy()
b=json.load(open('audio/beats.json'))['oh-no-robot-insects.mp3']; bt=np.array(b['beats']); ph=b['phase']
db=np.array([t for k,t in enumerate(bt) if (k-ph)%4==0])
k=np.round((db-db[0])/2.0).astype(int)
bar=np.polyfit(k,db,1)[0]; d0=np.median(db-bar*k)
# refine: least squares
A=np.vstack([k,np.ones_like(k)]).T; bar,d0=np.linalg.lstsq(A,db,rcond=None)[0]
print('bar %.5f d0 %.4f resid %.4f'%(bar,d0,np.abs(db-(d0+bar*k)).max()))
segs=[(d0,d0+8*bar,0.0),(d0+73*bar,d0+91*bar,16.0),(d0+114*bar,None,52.0)]
out=np.zeros((SR*60,2),np.float32)
XF=int(0.012*SR)
for i,(a,e,T) in enumerate(segs):
    ia=int(round(a*SR)); ie=len(x) if e is None else int(round(e*SR))
    seg=x[ia:ie].copy()
    n=len(seg); 
    # short fades at the splice to avoid clicks
    f=np.ones(n,np.float32)
    if i>0: f[:XF]=np.sin(np.linspace(0,np.pi/2,XF))**2
    if e is not None: f[-XF:]=np.cos(np.linspace(0,np.pi/2,XF))**2
    seg*=f[:,None]
    it=int(round(T*SR)); m=min(n,len(out)-it)
    out[it:it+m]+=seg[:m]
    print(f'seg{i}: song {a:.3f}-{(e if e else len(x)/SR):.3f} -> T {T:.3f}-{T+m/SR:.3f}')
# final fade over last 0.6s
fl=int(0.6*SR); out[-fl:]*=np.linspace(1,0,fl)[:,None]
np.save('audio/music_edit.npy',out)
json.dump({'bar':bar,'d0':d0,'segs':segs},open('audio/edit.json','w'))
def wr(p,a):
    a=np.clip(a,-1,1); w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype('<i2').tobytes()); w.close()
wr('audio/music_edit.wav',out)
