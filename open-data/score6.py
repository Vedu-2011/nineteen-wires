import numpy as np, csv, json, mne, sys
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import KFold, GroupKFold
mne.set_log_level('ERROR')
BN=['delta','theta','alpha','beta','gamma']
REG={'frontal':['Fp1','Fp2','F3','F4','F7','F8','Fz'],'central':['C3','C4','Cz'],'temporal':['T3','T4','T5','T6','T7','T8','P7','P8'],'parietal':['P3','P4','Pz'],'occipital':['O1','O2']}
def ident(tr,te,ytr,yte):
    mu=tr.mean(0); sd=tr.std(0); sd[sd==0]=1; A=(tr-mu)/sd; B=(te-mu)/sd
    d=(B**2).sum(1)[:,None]-2*B@A.T+(A**2).sum(1)[None,:]
    pred=ytr[d.argmin(1)]; return pred==yte
def partA(W,chs,groups=None):
    # W: list of arrays (n,ch,5) in time order
    tr=[];te=[];ytr=[];yte=[]
    for k,w in enumerate(W):
        n=len(w); a=int(round(n*0.4)); b=n-a
        tr.append(w[:a]); te.append(w[b:]); ytr+= [k]*a; yte+=[k]*(n-b)
    tr=np.concatenate(tr); te=np.concatenate(te); ytr=np.array(ytr); yte=np.array(yte)
    f=lambda x:x.reshape(len(x),-1)
    out={'people':len(W),'chance':round(1/len(W),4),'train_pieces':int(len(ytr)),'test_pieces':int(len(yte))}
    ok=ident(f(tr),f(te),ytr,yte); out['all']={'numbers':int(f(tr).shape[1]),'right':round(float(ok.mean()),4)}
    if groups is not None:
        out['all_by_group']={g:round(float(ok[np.array([groups[k]==g for k in yte])].mean()),4) for g in sorted(set(groups))}
    out['band']={BN[b]:{'numbers':tr.shape[1],'right':round(float(ident(tr[:,:,b],te[:,:,b],ytr,yte).mean()),4)} for b in range(5)}
    out['region']={}
    for r,names in REG.items():
        ix=[i for i,c in enumerate(chs) if c in names]
        out['region'][r]={'wires':[chs[i] for i in ix],'numbers':len(ix)*5,'right':round(float(ident(f(tr[:,ix]),f(te[:,ix]),ytr,yte).mean()),4)}
    return out
out={}
# dementia data
R=np.load('code/rel.npz'); ids=sorted(R.files); P={r['participant_id']:r['Group'] for r in csv.DictReader(open('data/participants.tsv'),delimiter='\t')}
chs=mne.io.read_raw_eeglab('data/sub-001_task-eyesclosed_eeg.set',preload=False).ch_names; print(chs)
gname={'A':'alzheimers','F':'frontotemporal','C':'healthy'}
out['A_dementia']=partA([R[i] for i in ids],chs,[gname[P[i]] for i in ids]); print(json.dumps(out['A_dementia']),flush=True)
# parkinson's data
rows=list(csv.reader(open('code/second-dataset-windows.csv'))); hdr=rows[0][2:]; rows=rows[1:]
chs2=[h[:-6] for h in hdr[::5]]; assert all(h.endswith('_delta') for h in hdr[::5]); print(chs2)
per={}; lab={}
for r in rows: per.setdefault(r[0],[]).append([float(v) for v in r[2:]]); lab[r[0]]=r[1]
pid=list(per); W2=[np.array(per[p]).reshape(-1,len(chs2),5) for p in pid]
def partA2(W,chs):
    W=[np.concatenate([w[:12],w[:0]]) if False else w for w in W]
    # first 12 train, last 12 test, middle 6 dropped: emulate by building arrays of 24 with 0.5 split after dropping the middle
    return W
tr_te=[np.concatenate([w[:12],w[18:]]) for w in W2]  # 24 pieces: first 12, last 12
def partA_fixed(W,chs):
    import copy
    tr=np.concatenate([w[:12] for w in W]); te=np.concatenate([w[12:] for w in W]); y=np.repeat(np.arange(len(W)),12)
    f=lambda x:x.reshape(len(x),-1); o={'people':len(W),'chance':round(1/len(W),4),'train_pieces':len(y),'test_pieces':len(y)}
    o['all']={'numbers':int(f(tr).shape[1]),'right':round(float(ident(f(tr),f(te),y,y).mean()),4)}
    o['band']={BN[b]:{'numbers':tr.shape[1],'right':round(float(ident(tr[:,:,b],te[:,:,b],y,y).mean()),4)} for b in range(5)}
    o['region']={}
    for r,names in REG.items():
        ix=[i for i,c in enumerate(chs) if c in names]
        o['region'][r]={'wires':[chs[i] for i in ix],'numbers':len(ix)*5,'right':round(float(ident(f(tr[:,ix]),f(te[:,ix]),y,y).mean()),4)}
    return o
out['A_parkinsons']=partA_fixed(tr_te,chs2); print(json.dumps(out['A_parkinsons']),flush=True)
json.dump(out,open('code/scores-v6.json','w'),indent=1)
# Part B
def acc(mk,X,y,splits):
    ok=0
    for tr,te in splits: ok+=(mk().fit(X[tr],y[tr]).predict(X[te])==y[te]).sum()
    return float(ok/len(y))
X=np.concatenate([R[i].reshape(len(R[i]),-1) for i in ids]); g=np.concatenate([[k]*len(R[i]) for k,i in enumerate(ids)])
a=[];b=[]
for s in range(5):
    y=np.random.default_rng(s).integers(0,2,len(ids))[g]; mk=lambda:RandomForestClassifier(200,random_state=s,n_jobs=4)
    a.append(acc(mk,X,y,KFold(10,shuffle=True,random_state=s).split(X))); b.append(acc(mk,X,y,GroupKFold(10).split(X,y,g))); print('rf dementia',s,a[-1],b[-1],flush=True)
out['B_dementia_random_forest']={'repeats':5,'shuffled_mean':round(np.mean(a),4),'shuffled_min':round(min(a),4),'shuffled_max':round(max(a),4),'by_person_mean':round(np.mean(b),4),'by_person_min':round(min(b),4),'by_person_max':round(max(b),4)}
json.dump(out,open('code/scores-v6.json','w'),indent=1)
X2=np.array([[float(v) for v in r[2:]] for r in rows]); pmap={p:k for k,p in enumerate(pid)}; g2=np.array([pmap[r[0]] for r in rows]); n=len(g2)
shuf=np.arange(n)%10; byp=g2%10
def coin(k,r): return (((k*2654435761 + r*40503) & 0xFFFFFFFF) >> 7) & 1
def foldacc(mk,X,y,fold):
    ok=0
    for f in range(10):
        te=fold==f; ok+=(mk().fit(X[~te],y[~te]).predict(X[te])==y[te]).sum()
    return float(ok/len(y))
for name,mkf in {'logistic':lambda r:(lambda:make_pipeline(StandardScaler(),LogisticRegression(C=.1,max_iter=2000))),'random_forest':lambda r:(lambda:RandomForestClassifier(200,random_state=r,n_jobs=4))}.items():
    a=[];b=[]
    for r in range(5):
        y=np.array([coin(k,r) for k in range(len(pid))])[g2]; a.append(foldacc(mkf(r),X2,y,shuf)); b.append(foldacc(mkf(r),X2,y,byp)); print(name,'parkinsons',r,a[-1],b[-1],flush=True)
    out['B_parkinsons_'+name]={'repeats':5,'shuffled_mean':round(np.mean(a),4),'shuffled_min':round(min(a),4),'shuffled_max':round(max(a),4),'by_person_mean':round(np.mean(b),4),'by_person_min':round(min(b),4),'by_person_max':round(max(b),4)}
    json.dump(out,open('code/scores-v6.json','w'),indent=1)
print('DONE')
