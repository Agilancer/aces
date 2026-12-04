# The trailer's sound: the music edit, the game's own foley at the compositor's cues, and cinematic hits made here.
import numpy as np, json, wave, sys, os, subprocess
SR = 48000; N = SR * 60
rng = np.random.default_rng(7)
def rd(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()) / 32768; return a.astype(np.float32)
def resample(x, ratio):                         # ratio > 1: faster and higher
    n = int(len(x) / ratio); return np.interp(np.arange(n) * ratio, np.arange(len(x)), x).astype(np.float32)
def foley(name, var=0):
    p = f'sfx/{name}_{var}.f32'
    if not os.path.exists(p): return None
    x = np.fromfile(p, dtype=np.float32); return resample(x, 44100 / SR)
t_ = lambda d: np.arange(int(d * SR)) / SR
def env_exp(d, a=.004, k=4): t = t_(d); return np.minimum(1, t / a) * np.exp(-k * t)
def lp(x, fc):                                   # one-pole low-pass
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
def stft_filter(x, centers, width=.5):
    # a moving band-pass: centers (Hz) per STFT frame, width in octaves
    n = 1024; hop = 256; w = np.hanning(n); out = np.zeros(len(x) + n); norm = np.zeros(len(x) + n)
    f = np.fft.rfftfreq(n, 1 / SR); frames = range(0, len(x) - n, hop)
    for j, i in enumerate(frames):
        c = centers[min(len(centers) - 1, int(j * len(centers) / max(1, len(frames))))]
        g = np.exp(-.5 * (np.log2(np.maximum(f, 1) / c) / width) ** 2)
        out[i:i + n] += np.fft.irfft(np.fft.rfft(x[i:i + n] * w) * g) * w; norm[i:i + n] += w * w
    return (out / np.maximum(norm, 1e-3))[:len(x)].astype(np.float32)
def norm(x, pk=1.0): m = np.abs(x).max(); return (x / m * pk).astype(np.float32) if m > 0 else x
SY = {}
def synth():
    d = 2.6; t = t_(d)
    f = 30 + 70 * np.exp(-t * 5); ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph) * env_exp(d, .003, 1.9)
    nz = lp(rng.standard_normal(len(t)).astype(np.float32), 900) * env_exp(d, .002, 9) * 3
    crack = rng.standard_normal(len(t)) * env_exp(d, .0005, 60) * .5
    SY['boom'] = norm(np.tanh(1.6 * (sub + .5 * nz + crack)), .95)
    d = .7; t = t_(d); f = 38 + 60 * np.exp(-t * 14); ph = 2 * np.pi * np.cumsum(f) / SR
    th = np.sin(ph) * env_exp(d, .002, 7) + rng.standard_normal(len(t)) * env_exp(d, .0005, 80) * .35
    SY['thump'] = norm(np.tanh(2 * th), .9)
    pl = foley('ui_close') ; pl = resample(pl, .72) if pl is not None else np.zeros(1000, np.float32)
    sl = np.zeros(int(.7 * SR), np.float32); sl[:len(SY['thump'])] += SY['thump'] * .8; sl[:len(pl)] += norm(pl, .8)[:len(sl)]
    SY['slam'] = norm(sl, .95)
    d = .55; nz = rng.standard_normal(int(d * SR)).astype(np.float32)
    cen = np.concatenate([np.geomspace(400, 3500, 40), np.geomspace(3500, 900, 30)])
    wh = stft_filter(nz, cen, .7) * np.sin(np.pi * np.linspace(0, 1, len(nz))) ** 2
    SY['whoosh'] = norm(wh, .8)
    d = 2.4; nz = rng.standard_normal(int(d * SR)).astype(np.float32)
    rs = stft_filter(nz, np.geomspace(250, 7000, 120), .9) * (np.linspace(0, 1, len(nz)) ** 2.5)
    t = t_(d); tone = np.sign(np.sin(2 * np.pi * np.cumsum(110 * 2 ** (t * 1.6)) / SR)) * .15 * (t / d) ** 3
    SY['riser'] = norm(rs + lp(tone.astype(np.float32), 2500), .8)
    d = .55; nz = rng.standard_normal(int(d * SR)).astype(np.float32); t = t_(d)
    sw = (nz - lp(nz, 3000)) * np.exp((t - d) * 7)
    SY['swell'] = norm(sw, .7)
    d = 1.8; t = t_(d); sh = np.zeros(len(t))
    for k in range(10): fr = 2200 * 2 ** (rng.random() * 1.6); sh += np.sin(2 * np.pi * fr * t + rng.random() * 6) * np.exp(-t * (1.5 + rng.random() * 2)) * (.5 + .5 * np.sin(2 * np.pi * (5 + k) * t))
    SY['shimmer'] = norm(sh * np.minimum(1, t / .01), .5)
    d = 4.2; t = t_(d); dr = sum(np.sin(2 * np.pi * f0 * t + k) * a for k, (f0, a) in enumerate([(55, 1), (82.4, .6), (110, .4), (164.8, .2)]))
    dr = dr * np.minimum(1, t / 1.8) * np.minimum(1, (d - t) / 1.5) + lp(rng.standard_normal(len(t)).astype(np.float32), 400) * .6 * np.minimum(1, t / 1.5) * np.minimum(1, (d - t) / 1.2)
    SY['drone'] = norm(dr.astype(np.float32), .6)
    fo = foley('ui_open'); SY['flip'] = norm(np.concatenate([fo, np.zeros(2000)]) if fo is not None else SY['whoosh'], .8)
synth()
ALIAS = {'place': ('ui_close', 1.5, 1.15), 'tick': ('coin', .8, 1), 'note2': ('note', 1, 1.26), 'burn': ('fire', .7, 1.2)}
GAIN = {'boom': .9, 'thump': .55, 'slam': .7, 'whoosh': .35, 'riser': .45, 'swell': .45, 'shimmer': .25, 'drone': .5, 'flip': .5,
        'ui_click': .25, 'ui_close': .4, 'coin': .35, 'note': .45, 'chord': .5, 'hit': .5, 'hit_heavy': .6, 'swing': .35, 'boss_roar': .55,
        'fire': .5, 'cold': .5, 'heal': .4, 'shadow': .45, 'crit': .45, 'levelup': .35, 'loot': .3, 'loot_rare': .35, 'holy': .5, 'mob_die': .5}
def sound(n, r):
    vol = 1
    if n in ALIAS: a = ALIAS[n]; n, vol, r = a[0], a[1], r * a[2]
    x = SY.get(n)
    if x is None: x = foley(n, int(rng.random() * 2)); 
    if x is None: x = foley(n, 0)
    if x is None: print('no sound', n); return None, 0
    if r != 1: x = resample(x, r * (0.98 + rng.random() * .04))
    return x, vol * GAIN.get(n, .45)
def main(cues_path, out):
    cues = json.load(open(cues_path))
    mus = rd('audio/music_edit.wav')[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
    # stop-downs: the music falls silent the half beat before the slam into the climax and before the title
    g = np.ones(N, np.float32)
    def gap(a, b, fade=.06):
        ia, ib, nf = int(a * SR), int(b * SR), int(fade * SR); g[ia:ib] = 0; g[ia - nf:ia] = np.minimum(g[ia - nf:ia], np.linspace(1, 0, nf))
    gap(15.54, 16.0); gap(51.74, 52.0, .04)
    # ducks: the music steps back under the game's own line ticks and chord (cue 'duck': v = depth, r = seconds)
    for c in cues:
        if c['n'] != 'duck': continue
        if 16.0 <= c['t'] < 18.3: continue            # the drop: the music never steps back
        a, b, dp = c['t'], c['t'] + c['r'], c['v']
        ia, ib = int(a * SR), int(b * SR); at, rl = int(.04 * SR), int(.25 * SR)
        w = np.ones(N, np.float32); w[ia:ib] = 1 - dp
        w[max(0, ia - at):ia] = np.minimum(w[max(0, ia - at):ia], np.linspace(1, 1 - dp, ia - max(0, ia - at)))
        w[ib:ib + rl] = np.minimum(w[ib:ib + rl], np.linspace(1 - dp, 1, len(w[ib:ib + rl])))
        g *= w
    mus *= g[:, None]
    fx = np.zeros((N, 2), np.float32)
    for c in cues:
        if c['n'] == 'duck': continue
        x, v = sound(c['n'], c['r']);
        if x is None: continue
        i = int(c['t'] * SR); 
        if i >= N: continue
        x = x[:N - i] * v * c['v']
        pan = .5 + (rng.random() - .5) * .3 if c['n'] not in ('boom', 'drone', 'riser', 'thump', 'slam') else .5
        fx[i:i + len(x), 0] += x * np.sqrt(1 - pan) * 1.41; fx[i:i + len(x), 1] += x * np.sqrt(pan) * 1.41
    # the music ducks a little under the big hits (an envelope of the effects bus), then one bus with a look-ahead limiter
    blk = 240; nb = N // blk
    fe = np.abs(fx[:nb * blk]).max(1).reshape(nb, blk).max(1)
    env = np.empty(nb, np.float32); s = 0.0
    for j in range(nb):
        s = fe[j] if fe[j] > s else s * .985 + fe[j] * .015
        env[j] = s
    duck = 1 / (1 + 1.1 * np.maximum(0, env - .25))
    dk = np.interp(np.arange(N), np.arange(nb) * blk + blk / 2, duck).astype(np.float32)
    dk[int(16.0 * SR):int(18.3 * SR)] = 1                        # no duck under the drop
    # ...but the drop's foe dies on 18.04: the music steps back 4 dB for 120 ms so the death cuts through
    d4 = 10 ** (-4 / 20); ia, ib = int(18.03 * SR), int(18.15 * SR); at, rl = int(.01 * SR), int(.06 * SR)
    dk[ia:ib] = d4; dk[ia - at:ia] = np.linspace(1, d4, at); dk[ib:ib + rl] = np.linspace(d4, 1, rl)
    # hard silence, music and effects, before the drop and before the title
    sil = np.ones(N, np.float32)
    for a, b, fd in ((15.62, 15.995, .08), (51.74, 51.995, .03)):
        ia, ib, nf = int(a * SR), int(b * SR), int(fd * SR); sil[ia:ib] = 0; sil[ia - nf:ia] = np.linspace(1, 0, nf)
    fx *= sil[:, None]
    mix = mus * 0.9 * dk[:, None] + fx * 0.62
    pk = np.abs(mix).max(); print('peak before', round(float(pk), 3))
    # look-ahead limiter on 5 ms blocks: gain = ceiling / peak, attack within the look-ahead, release ~120 ms
    blk = 240; nb = N // blk; ceil = .54
    bp = np.abs(mix[:nb * blk]).max(1).reshape(nb, blk).max(1)
    need = np.minimum(1, ceil / np.maximum(bp, 1e-6))
    la = 2; need = np.min(np.stack([np.roll(need, -k) for k in range(la + 1)]), 0)
    gr = np.empty(nb, np.float32); s = 1.0
    for j in range(nb):
        s = need[j] if need[j] < s else min(need[j], s + (1 - s) * .04)
        gr[j] = s
    gain = np.interp(np.arange(N), np.arange(nb) * blk + blk / 2, gr).astype(np.float32)
    mix = mix * gain[:, None]
    # a breath before the drop's foe dies, after the limiter so it is not given back: the mix sinks 6 dB over
    # 17.80-18.02 and comes back on 18.04, so the death lands as a jump
    pre = np.ones(N, np.float32); ia, ib, ic = int(17.80 * SR), int(18.02 * SR), int(18.035 * SR)
    pre[ia:ib] = np.linspace(1, 10 ** (-6 / 20), ib - ia); pre[ib:ic] = np.linspace(10 ** (-6 / 20), 1, ic - ib)
    mix *= pre[:, None]
    print('limiter: max reduction', round(float(20 * np.log10(gr.min())), 1), 'dB; frames reduced >3 dB', int((gr < .708).sum()))
    mix = np.tanh(mix / .95) * .95
    w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    # loudness: two-pass EBU R128 to -14 LUFS, true peak -1
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'loudnorm=I=-14:TP=-2.6:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    js = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
    af = f"loudnorm=I=-14:TP=-2.6:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true"
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out, '-af', af, '-ar', str(SR), out.replace('.wav', '_ln.wav')], check=True)
    print('loudness in', js['input_i'], 'LUFS ->', -14)
main(sys.argv[1], sys.argv[2])
