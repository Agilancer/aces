import numpy as np, subprocess, sys, os, json
SR=22050; HOP=220  # ~100.2 fps
def load(p):
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.float32).copy()
def onset(x):
    n=2048; fr=np.lib.stride_tricks.sliding_window_view(x,n)[::HOP]
    S=np.abs(np.fft.rfft(fr*np.hanning(n),axis=1)); f=np.fft.rfftfreq(n,1/SR)
    L=np.log1p(100*S)
    fl=np.maximum(0,np.diff(L,axis=0)); fl=np.vstack([np.zeros((1,fl.shape[1])),fl])
    on=fl.sum(1); low=fl[:,f<200].sum(1)
    on=on-np.convolve(on,np.ones(50)/50,'same'); on=np.maximum(on,0); on/=on.std()+1e-9
    low=low-np.convolve(low,np.ones(50)/50,'same'); low=np.maximum(low,0); low/=low.std()+1e-9
    rms=np.sqrt((fr**2).mean(1))
    return on,low,rms
def tempo(on,fps):
    seg=on[:int(fps*120)]
    ac=np.correlate(seg,seg,'full')[len(seg)-1:]
    lags=np.arange(1,int(fps*2)); bpm=60*fps/lags
    w=np.exp(-0.5*(np.log2(bpm/125)/1.0)**2)
    sc=ac[1:int(fps*2)]*w
    m=(bpm>60)&(bpm<200); i=np.argmax(np.where(m,sc,-1)); 
    # refine with parabola
    return 60*fps/lags[i], lags[i]
def track(on,period,fps,alpha=400):
    N=len(on); D=np.zeros(N); P=np.zeros(N,int)-1
    for t in range(N):
        lo=int(t-2*period); hi=int(t-period/2)
        if hi<=0: D[t]=on[t]; continue
        lo=max(lo,0); prev=np.arange(lo,hi)
        pen=-alpha*(np.log((t-prev)/period))**2
        s=D[prev]+pen; j=np.argmax(s); D[t]=on[t]+s[j]; P[t]=prev[j]
    t=np.argmax(D[-int(period*2):])+N-int(period*2); b=[t]
    while P[b[-1]]>=0: b.append(P[b[-1]])
    return np.array(b[::-1])
fps=SR/HOP
res={}
for p in sys.argv[2:]:
    x=load(os.path.join(sys.argv[1],p)); on,low,rms=onset(x)
    bpm,lag=tempo(on,fps)
    bt=track(on,lag,fps)
    ib=np.diff(bt)/fps
    # downbeat phase: which beat mod 4 has most low-band onset
    acc=[low[bt[k::4]].mean() for k in range(4)]
    ph=int(np.argmax(acc))
    res[p]=dict(bpm=float(60/np.median(ib)),beats=(bt/fps).round(3).tolist(),phase=ph)
    print(p, 'acbpm %.1f'%bpm, 'median %.2f'%(60/np.median(ib)), 'ibi std %.3f'%ib.std(), 'downbeat acc',np.round(acc,2), 'nbeats',len(bt))
json.dump(res,open('audio/beats.json','w'))
