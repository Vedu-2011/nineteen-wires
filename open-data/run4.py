import mne, numpy as np, glob, os, csv
from scipy.signal import welch
mne.set_log_level('ERROR')
WANT=['Fp1','Fp2','F3','F4','C3','C4','P3','P4','O1','O2','F7','F8',('T7','T3'),('T8','T4'),('P7','T5'),('P8','T6'),'Fz','Cz','Pz']
BANDS=[(0.5,4),(4,8),(8,13),(13,25),(25,45)]
P={r['participant_id']:r['GROUP'] for r in csv.DictReader(open('data2/participants.tsv'),delimiter='\t')}
files=sorted(glob.glob('data2/sub-*_eeg.set')); recs={}
for f in files:
    raw=mne.io.read_raw_eeglab(f,preload=False); up={c.upper():c for c in raw.ch_names}; pick=[]
    for w in WANT:
        w=w if isinstance(w,tuple) else (w,); pick.append(next((up[a.upper()] for a in w if a.upper() in up),None))
    recs[os.path.basename(f)[:7]]=(f,pick,raw.info['sfreq'],raw.n_times)
ok=[all(r[1][k] is not None for r in recs.values()) for k in range(19)]
print('channels present for everyone:',sum(ok),'of 19; dropped:',[WANT[k] for k in range(19) if not ok[k]])
names=[(w if isinstance(w,str) else w[0]) for k,w in enumerate(WANT) if ok[k]]
rows=[];left=[]
for sid,(f,pick,sf,nt) in recs.items():
    raw=mne.io.read_raw_eeglab(f,preload=True); x=raw.get_data(picks=[p for k,p in enumerate(pick) if ok[k]]); w=int(4*sf); n=x.shape[1]//w
    if n<30: left.append((sid,n)); continue
    ep=x[:,:n*w].reshape(x.shape[0],n,w).transpose(1,0,2)[np.linspace(0,n-1,30).astype(int)]
    fr,p=welch(ep,fs=sf,nperseg=int(2*sf),axis=-1); tot=p[...,(fr>=0.5)&(fr<=45)].sum(-1)
    rel=np.stack([p[...,(fr>=a)&(fr<b)].sum(-1)/tot for a,b in BANDS],-1)
    for r in rel: rows.append([sid,'parkinsons' if P[sid]=='PD' else 'control']+[f'{v:.4f}' for v in r.ravel()])
print('people used',len(recs)-len(left),'left out',left)
w=csv.writer(open('code/second-dataset-windows.csv','w',newline='')); w.writerow(['person','label']+[f'{c}_{b}' for c in names for b in ['delta','theta','alpha','beta','gamma']]); w.writerows(rows)
