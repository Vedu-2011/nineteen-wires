import numpy as np, csv, json, warnings
from sklearn.linear_model import LogisticRegressionCV
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import StratifiedKFold
from sklearn.metrics import roc_auc_score
warnings.filterwarnings('ignore'); rng=np.random.default_rng(0)
CH=['Fp1','Fp2','F3','F4','C3','C4','P3','P4','O1','O2','F7','F8','T3','T4','T5','T6','Fz','Cz','Pz']
fr=[CH.index(c) for c in ['Fp1','Fp2','F3','F4','F7','F8','Fz']]; bk=[CH.index(c) for c in ['P3','P4','O1','O2','T5','T6','Pz']]
R=np.load('code/rel.npz'); P={r['participant_id']:r for r in csv.DictReader(open('data/participants.tsv'),delimiter='\t')}
ids=[i for i in sorted(R.files) if P[i]['Group'] in 'AF']; y=np.array([P[i]['Group']=='A' for i in ids]).astype(int)
def f(i):
    m=np.median(R[i],0); return np.r_[np.log(m[fr].mean(0)/m[bk].mean(0)), np.log(m.mean(0))]
X=np.array([f(i) for i in ids])
def mk(): return make_pipeline(StandardScaler(), LogisticRegressionCV(Cs=[.001,.01,.1,1],cv=StratifiedKFold(5,shuffle=True,random_state=0),max_iter=5000))
def ci(g,n,B=2000):
    v=[]
    for _ in range(B):
        ix=rng.integers(0,n,n)
        try: v.append(g(ix))
        except Exception: pass
    return [round(float(np.percentile(v,2.5)),3),round(float(np.percentile(v,97.5)),3)]
def run(X):
    n=len(y); p=np.array([mk().fit(X[np.arange(n)!=k],y[np.arange(n)!=k]).predict_proba(X[k:k+1])[0,1] for k in range(n)]); pr=(p>=.5).astype(int); ans=(p<.35)|(p>.65)
    return {'n':n,'right':int((pr==y).sum()),'acc':round(float((pr==y).mean()),3),'acc_ci':ci(lambda ix:(pr[ix]==y[ix]).mean(),n),'alz_caught':f"{int(pr[y==1].sum())} of {int(y.sum())}",'ftd_caught':f"{int((1-pr[y==0]).sum())} of {int((1-y).sum())}",
     'auc':round(float(roc_auc_score(y,p)),3),'auc_ci':ci(lambda ix:roc_auc_score(y[ix],p[ix]),n),'always_alz':round(float(y.mean()),3),'model_minus_always_ci':ci(lambda ix:(pr[ix]==y[ix]).mean()-y[ix].mean(),n),
     'cant_tell':{'answered':int(ans.sum()),'right':int((pr[ans]==y[ans]).sum())},'people':[{'id':i,'p':round(float(q),4)} for i,q in zip(ids,p)]}
res={'ten_numbers':run(X),'front_back_only':run(X[:,:5])}
json.dump(res,open('code/scores-v2.json','w'),indent=1)
for k,v in res.items(): print(k,{a:b for a,b in v.items() if a!='people'})
