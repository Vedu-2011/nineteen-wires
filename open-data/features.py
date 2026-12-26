import mne, numpy as np, glob, os, sys
from scipy.signal import welch
mne.set_log_level('ERROR')
BANDS=[(0.5,4),(4,8),(8,13),(13,25),(25,45)]
out={}
for f in sorted(glob.glob('data/sub-*_eeg.set')):
    sid=os.path.basename(f)[:7]
    raw=mne.io.read_raw_eeglab(f,preload=True)
    x=raw.get_data()*1e6; sf=raw.info['sfreq']
    if sid=='sub-001': print(raw.ch_names, sf, x.shape, x.std())
    w=int(4*sf); n=x.shape[1]//w
    ep=x[:, :n*w].reshape(x.shape[0], n, w).transpose(1,0,2)
    fr,p=welch(ep,fs=sf,nperseg=int(2*sf),axis=-1)
    tot=p[...,(fr>=0.5)&(fr<=45)].sum(-1)
    rel=np.stack([p[...,(fr>=a)&(fr<b)].sum(-1)/tot for a,b in BANDS],-1)  # n,19,5
    out[sid]=rel.astype(np.float32)
np.savez_compressed('code/rel.npz',**out)
print(len(out), sum(v.shape[0] for v in out.values()))
