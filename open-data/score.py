import numpy as np, csv, json, warnings
from sklearn.linear_model import LogisticRegression, LogisticRegressionCV
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import StratifiedKFold, GroupKFold, KFold
from sklearn.metrics import roc_auc_score
warnings.filterwarnings('ignore')
rng=np.random.default_rng(0)
R=np.load('code/rel.npz'); P={r['participant_id']:r for r in csv.DictReader(open('data/participants.tsv'),delimiter='\t')}
ids=sorted(R.files); grp={i:P[i]['Group'] for i in ids}
feat={i:np.median(R[i],0).ravel() for i in ids}
ratio={i:float(np.median(R[i],0)[:,1].mean()/np.median(R[i],0)[:,2].mean()) for i in ids}
def mk(): return make_pipeline(StandardScaler(), LogisticRegressionCV(Cs=[.001,.01,.1,1],cv=StratifiedKFold(5,shuffle=True,random_state=0),max_iter=5000))
def loso(pos,neg):
    S=[i for i in ids if grp[i] in (pos,neg)]; X=np.array([feat[i] for i in S]); y=np.array([grp[i]==pos for i in S]).astype(int); r=np.array([ratio[i] for i in S])
    p=np.zeros(len(S)); rb=np.zeros(len(S),int)
    for k in range(len(S)):
        tr=np.arange(len(S))!=k
        p[k]=mk().fit(X[tr],y[tr]).predict_proba(X[k:k+1])[0,1]
        # ratio baseline: best cut on training people (higher ratio => pos)
        cs=np.sort(r[tr]); cand=(cs[1:]+cs[:-1])/2
        acc=[((r[tr]>c).astype(int)==y[tr]).mean() for c in cand]; c=cand[int(np.argmax(acc))]
        rb[k]=int(r[k]>c)
    return S,y,p,rb,r
def ci(f,n,B=2000):
    v=[]
    for _ in range(B):
        ix=rng.integers(0,n,n)
        try: v.append(f(ix))
        except Exception: pass
    return [round(float(np.percentile(v,2.5)),3),round(float(np.percentile(v,97.5)),3)]
def report(pos,neg):
    S,y,p,rb,r=loso(pos,neg); pred=(p>=.5).astype(int); n=len(S); a=np.arange(n)
    o={'n':n,'n_pos':int(y.sum()),'acc':round(float((pred==y).mean()),3),'acc_ci':ci(lambda ix:(pred[ix]==y[ix]).mean(),n),
       'sens':round(float(pred[y==1].mean()),3),'spec':round(float(1-pred[y==0].mean()),3),
       'auc':round(float(roc_auc_score(y,p)),3),'auc_ci':ci(lambda ix:roc_auc_score(y[ix],p[ix]),n),
       'confusion':{'pos_called_pos':int(((pred==1)&(y==1)).sum()),'pos_called_neg':int(((pred==0)&(y==1)).sum()),'neg_called_pos':int(((pred==1)&(y==0)).sum()),'neg_called_neg':int(((pred==0)&(y==0)).sum())},
       'always_pos':round(float(y.mean()),3),'always_pos_ci':ci(lambda ix:y[ix].mean(),n),
       'ratio_acc':round(float((rb==y).mean()),3),'ratio_acc_ci':ci(lambda ix:(rb[ix]==y[ix]).mean(),n),'ratio_auc':round(float(roc_auc_score(y,r)),3),
       'model_minus_ratio_ci':ci(lambda ix:(pred[ix]==y[ix]).mean()-(rb[ix]==y[ix]).mean(),n),
       'model_minus_always_ci':ci(lambda ix:(pred[ix]==y[ix]).mean()-y[ix].mean(),n)}
    ans=(p<.35)|(p>.65)
    o['cant_tell']={'answered':int(ans.sum()),'right_of_answered':int((pred[ans]==y[ans]).sum()),'acc_answered':round(float((pred[ans]==y[ans]).mean()),3),'acc_answered_ci':ci(lambda ix:(pred[ix][ans[ix]]==y[ix][ans[ix]]).mean(),n)}
    o['people']=[{'id':s,'truth':grp[s],'p':round(float(q),4),'ratio_call':int(b)} for s,q,b in zip(S,p,rb)]
    return o
res={'A_vs_C':report('A','C'),'A_vs_F':report('A','F')}
# FTD specificity: train on all A+C, score F
S=[i for i in ids if grp[i] in 'AC']; m=mk().fit(np.array([feat[i] for i in S]),np.array([grp[i]=='A' for i in S]).astype(int))
F=[i for i in ids if grp[i]=='F']; pf=m.predict_proba(np.array([feat[i] for i in F]))[:,1]
res['F_scored_by_A_vs_C']={'n':len(F),'called_alz':int((pf>=.5).sum()),'cant_tell':int(((pf>=.35)&(pf<=.65)).sum()),'people':[{'id':i,'p':round(float(q),4)} for i,q in zip(F,pf)]}
# leak check at window level
S=[i for i in ids if grp[i] in 'AC']; Xw=np.concatenate([R[i].reshape(len(R[i]),-1) for i in S]); yw=np.concatenate([[int(grp[i]=='A')]*len(R[i]) for i in S]); gw=np.concatenate([[k]*len(R[i]) for k,i in enumerate(S)])
def wl(splits):
    ok=0
    for tr,te in splits:
        mm=make_pipeline(StandardScaler(),LogisticRegression(C=.1,max_iter=2000)).fit(Xw[tr],yw[tr]); ok+=(mm.predict(Xw[te])==yw[te]).sum()
    return round(float(ok/len(yw)),3)
res['leak']={'windows':int(len(yw)),'shuffled_windows_acc':wl(KFold(10,shuffle=True,random_state=0).split(Xw)),'by_person_acc':wl(GroupKFold(10).split(Xw,yw,gw)),'model':'logistic regression C=0.1 on single 4-s windows, 95 features'}
json.dump(res,open('code/scores-v1.json','w'),indent=1)
for k,v in res.items(): print(k,{a:b for a,b in v.items() if a!='people'})
