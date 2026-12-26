import mne, numpy as np, json, csv, base64, os, glob
from scipy.signal import resample_poly
from sklearn.linear_model import LogisticRegressionCV
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedKFold
mne.set_log_level('ERROR')
OUT='pkg/data'; os.makedirs(OUT+'/clips',exist_ok=True)
S=json.load(open('code/scores-v1.json')); R=np.load('code/rel.npz')
P={r['participant_id']:r for r in csv.DictReader(open('data/participants.tsv'),delimiter='\t')}
pm={d['id']:d for d in S['A_vs_C']['people']}; pf={d['id']:d['p'] for d in S['F_scored_by_A_vs_C']['people']}
CH=None; people=[]
for f in sorted(glob.glob('data/sub-*_eeg.set')):
    sid=os.path.basename(f)[:7]; raw=mne.io.read_raw_eeglab(f,preload=True); CH=raw.ch_names
    x=raw.get_data()*1e6; sf=int(raw.info['sfreq']); s0=60*sf
    clip=resample_poly(x[:,s0:s0+10*sf],1,5,axis=1)  # 100 Hz, 10 s
    q=np.clip(np.round(clip*10),-32767,32767).astype('<i2')
    open(f'{OUT}/clips/{sid}.bin','wb').write(q.tobytes())
    med=np.median(R[sid],0)  # 19x5
    g=P[sid]['Group']; p=pm[sid]['p'] if sid in pm else pf[sid]
    people.append({'id':sid,'group':{'A':'alzheimers','F':'ftd','C':'healthy'}[g],'age':int(P[sid]['Age']),'sex':P[sid]['Gender'],'minutes':round(x.shape[1]/sf/60,1),
      'p_alz':p,'call':'alzheimers' if p>.65 else 'healthy' if p<.35 else 'cant_tell','scored_by':'model that never saw this person (leave-one-person-out)' if sid in pm else 'model trained on all 65 Alzheimer\'s and healthy people',
      'theta_alpha_ratio':round(float(med[:,1].mean()/med[:,2].mean()),3),'band_share_mean':[round(float(v),4) for v in med.mean(0)],'slow_share_by_channel':[round(float(v),4) for v in med[:,:2].sum(1)]})
json.dump({'channels':CH,'clip':{'hz':100,'seconds':10,'start_second':60,'dtype':'int16 little-endian, channel by channel','unit':'0.1 microvolt'},'bands':{'delta':[0.5,4],'theta':[4,8],'alpha':[8,13],'beta':[13,25],'gamma':[25,45]},'people':people},open(OUT+'/people.json','w'))
# final model on all 65, for the method page
ids=[d['id'] for d in S['A_vs_C']['people']]; X=np.array([np.median(R[i],0).ravel() for i in ids]); y=np.array([P[i]['Group']=='A' for i in ids]).astype(int)
sc=StandardScaler().fit(X); m=LogisticRegressionCV(Cs=[.001,.01,.1,1],cv=StratifiedKFold(5,shuffle=True,random_state=0),max_iter=5000).fit(sc.transform(X),y)
W=m.coef_[0].reshape(19,5)
json.dump({'C':float(np.ravel(m.C_)[0]),'mean':sc.mean_.round(5).tolist(),'scale':sc.scale_.round(5).tolist(),'coef':m.coef_[0].round(5).tolist(),'intercept':float(m.intercept_[0]),'feature_order':'channel by channel, then delta, theta, alpha, beta, gamma','weight_by_band_summed_over_channels':dict(zip(['delta','theta','alpha','beta','gamma'],W.sum(0).round(3).tolist()))},open(OUT+'/model.json','w'))
S2={k:{a:b for a,b in v.items() if a!='people'} for k,v in S.items()}; json.dump(S2,open(OUT+'/scores.json','w'),indent=1)
print(json.dumps(people[0])); print(m.C_, W.sum(0).round(2))
import collections; print(collections.Counter((d['group'],d['call']) for d in people))
