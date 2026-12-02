"""Rebuild the three small CPU-trained neural decoders. Requires Python 3.9+ and NumPy.
From the repository root: python3 training/train_neural_media.py
Synthetic paired targets are generated here; browser inference never uses their formulas.
"""
import itertools
import json
from pathlib import Path
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "assets" / "neural"
W, H, RATE, SECONDS = 64, 36, 8000, 1.2
X, Y = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, H))
TIME = np.arange(round(RATE * SECONDS)) / RATE


def sigmoid(x):
    return 1 / (1 + np.exp(-np.clip(x, -60, 60)))


def paint(image, mask, rgb):
    return image * (1 - mask[..., None]) + np.array(rgb) * mask[..., None]


def target_scene(values, video):
    terrain, light, action, z = values[:4]
    t = (values[-1] + 1) / 2 if video else .5
    night = light > 0
    top = np.array([.10, .14, .31] if night else [.62,.49,.68])
    horizon = np.array([.49,.54,.68] if night else [.99,.77,.57])
    bg = top[None,None,:] + (horizon-top)[None,None,:] * (1-(1-Y)**1.6)[...,None]
    sun_x = (.67 + .065*z) if video else (.30 if action < 0 else .73) + .043*z
    sun_y = .285 + .03*z
    distance = np.sqrt(((X-sun_x)*1.68)**2+(Y-sun_y)**2)
    bg=paint(bg,.25*np.exp(-(distance/.26)**2),[1,.84,.68])
    bg=paint(bg,sigmoid((.095-distance)*150),[.94,.96,.88] if night else [1,.91,.66])
    colors = [[.34,.35,.52],[.22,.27,.43],[.12,.19,.32]] if night else [[.74,.54,.57],[.55,.39,.50],[.30,.29,.42]]
    for i,color in enumerate(colors):
        freq = (1.03+i*.17) if terrain<0 else (.77+i*.11)
        base=.54+.105*i+.031*z
        phase=.33*z+i*.77
        wave = np.sin(X*freq*2*np.pi+phase)
        if terrain<0:wave=2/np.pi*np.arcsin(np.clip(wave,-1,1))
        ridge=base+.092*wave+.031*np.sin(X*12.4+phase)
        bg=paint(bg,sigmoid((Y-ridge)*110),color)
    if video:
        # The labeled trajectory exists only in the training target.
        ox=.24+.44*t+.017*z if action<0 else .42+.026*z
        oy=.35+.015*np.sin(np.pi*t) if action<0 else .45-.25*t
        disk=np.sqrt(((X-ox)*1.65)**2 + ((Y-oy)*.8)**2)
        bg=paint(bg,sigmoid((.056-disk)*180),[1,.47,.32])
        stripe=sigmoid((.057-disk)*150)*np.exp(-((X-ox)/.009)**2)
        bg=paint(bg,stripe,[1,.80,.48])
        basket=sigmoid((.016-np.abs(X-ox))*190)*sigmoid((.011-np.abs(Y-oy-.077))*210)
        bg=paint(bg,basket,[.24,.19,.24])
    return np.asarray(bg.ravel(),dtype=np.float32)


def target_audio(values):
    bright, pitch, tail, z = values
    hz = 261.6256 if pitch<0 else 391.9954
    phase=2*np.pi*hz*TIME
    attack=(1 - np.exp(-TIME/(.008+.004*(z+1))))
    decay=6.2 if tail<0 else 2.0
    env=attack * np.exp(-TIME*(decay+.42*z))*np.minimum(1,(SECONDS-TIME)/.07)
    if bright>0:
        wave=.64*np.sin(phase)+(.33+.07*z)*np.sin(2.69*phase)+.17*np.sin(4.13*phase)
    else:
        wave=.82*np.sin(phase)+(.12+.055*z)*np.sin(2*phase)+.045*np.sin(3*phase)
    return np.asarray(wave*env*.67,np.float32)


def dataset(mode,count,rng):
    features=[];targets=[]
    for cats in itertools.product([-1.,1.], repeat=3):
        for z in rng.uniform(-1,1,count):
            times=np.linspace(-1,1,11) if mode=='video' else [0.]
            for t in times:
                row=[*cats,z]+([t] if mode=='video' else [])
                features.append(row)
                targets.append(target_audio(row) if mode=='audio' else target_scene(row,mode=='video'))
    return np.asarray(features,np.float32),np.asarray(targets,np.float32)


def pack(name, arrays):
    offset=0;meta={};chunks=[];dequant=[]
    for key,a in arrays:
        scale = float(np.max(np.abs(a)))/32767 or 1.
        packed=np.clip(np.rint(a/scale),-32767,32767).astype('<i2')
        chunks.append(packed.tobytes())
        meta[key]={'shape':list(a.shape),'offset':offset,'scale':scale}
        offset+=packed.size
        dequant.append(np.asarray(packed,dtype=np.float32)*scale)
    (ROOT/(name+'.bin')).write_bytes(b''.join(chunks))
    return meta,dequant,offset


def train(mode):
    rng=np.random.default_rng(47051)
    x,y=dataset(mode,10 if mode=='video' else 22,rng)
    vx,vy=dataset(mode,3 if mode=='video' else 7,rng)
    # Also hold out video time positions: validation uses the midpoints between training frames.
    if mode=='video':
        vx[:,-1]=np.clip(vx[:,-1]+.09,-1,1)
        vy=np.asarray([target_scene(v,True) for v in vx],np.float32)
    center=y.mean(0)
    yc=y-center
    # Randomized PCA gives an efficient learned output layer. Only training targets enter this fit.
    rank={'image':24,'video':40,'audio':16}[mode]
    proj=rng.standard_normal((yc.shape[1],rank+7),dtype=np.float32)
    q,_=np.linalg.qr(yc@proj)
    q,_=np.linalg.qr(yc@(yc.T@q))
    _,_,v=np.linalg.svd(q.T@yc,full_matrices=False)
    basis=v[:rank]
    coeff=yc@basis.T
    spread=np.maximum(.13,coeff.std(0))
    target=coeff/spread
    inp=x.shape[1]
    params=[rng.normal(0,.50,(inp,56)),np.zeros(56),rng.normal(0,.18,(56,48)),np.zeros(48),
            rng.normal(0,.09,(48,rank)),np.zeros(rank)]
    params=[np.asarray(p,np.float32) for p in params]
    adam_m=[np.zeros_like(p) for p in params];adam_v=[np.zeros_like(p) for p in params]
    for step in range(1,3001):
        ix=rng.integers(len(x),size=96)
        h1=np.tanh(x[ix]@params[0]+params[1]);h2=np.tanh(h1@params[2]+params[3])
        pred=h2@params[4]+params[5]
        error=(pred-target[ix])*(2/(rank*len(ix)))
        d2=(error@params[4].T)*(1-h2*h2);d1=(d2@params[2].T)*(1-h1*h1)
        grads=[x[ix].T@d1,d1.sum(0),h1.T@d2,d2.sum(0),h2.T@error,error.sum(0)]
        lr=.003 if step<2100 else .0012
        for j,g in enumerate(grads):
            adam_m[j]=.9*adam_m[j]+.1*g;adam_v[j]=.999*adam_v[j]+.001*g*g
            params[j]-=lr*(adam_m[j]/(1-.9**step))/(np.sqrt(adam_v[j]/(1-.999**step))+1e-8)
    keys=['w1','b1','w2','b2','w3','b3','decoder','mean']
    meta,weights,size=pack(mode,list(zip(keys,[*params,basis*spread[:,None],center])))
    def infer(v):
        w1,b1,w2,b2,w3,b3,w4,b4=weights
        return ((np.tanh(np.tanh(v@w1+b1)@w2+b2)@w3+b3)@w4+b4)
    baseline=float(np.sqrt(np.mean((vy-center)**2)))
    holdout=float(np.sqrt(np.mean((vy-infer(vx))**2)))
    train_error=float(np.sqrt(np.mean((y-infer(x))**2)))
    assert all(np.isfinite(a).all() for a in weights)
    assert holdout<baseline*.65,(mode,holdout,baseline)
    probe_input=vx[0]
    probe_indices=np.linspace(0,y.shape[1]-1,12).astype(int)
    probe={'input':probe_input.tolist(),'indices':probe_indices.tolist(),'values':infer(probe_input)[probe_indices].tolist()}
    result={'mode':mode,'arrays':meta,'params':size,'training':len(x),'heldout':len(vx),'baseline':baseline,
            'holdout':holdout,'trainError':train_error,'width':W,'height':H,'sampleRate':RATE,'seconds':SECONDS,
            'hidden':[56,48,rank], 'format':'i16le-linear-v1','probe':probe}
    (ROOT/(mode+'.json')).write_text(json.dumps(result,indent=2)+'\n')
    print(mode,size,'weights;',len(x),'training examples;',len(vx),'holdout; RMSE',holdout,'constant mean',baseline,flush=True)


if __name__=='__main__':
    ROOT.mkdir(exist_ok=True,parents=True)
    for model in (sys.argv[1:] or ['image','video','audio']):
        if model not in {'image','video','audio'}:raise ValueError(model)
        # Apple Accelerate may set spurious floating-point flags in otherwise finite matmuls.
        # Explicit weight and held-out error assertions above still reject non-finite results.
        with np.errstate(divide='ignore',over='ignore',invalid='ignore'):
            train(model)
