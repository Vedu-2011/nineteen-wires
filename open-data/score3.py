import numpy as np, csv, json
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import KFold, GroupKFold
R=np.load('code/rel.npz'); P={r['participant_id']:r for r in csv.DictReader(open('data/participants.tsv'),delimiter='\t')}
ids=sorted(R.files)
def data(S): 
    X=np.concatenate([R[i].reshape(len(R[i]),-1) for i in S]); g=np.concatenate([[k]*len(R[i]) for k,i in enumerate(S)]); return X,g
M={'nearest_neighbor':lambda:make_pipeline(StandardScaler(),KNeighborsClassifier(1,n_jobs=4)),'logistic':lambda:make_pipeline(StandardScaler(),LogisticRegression(C=.1,max_iter=2000))}
def acc(mk,X,y,splits):
    ok=0
    for tr,te in splits: ok+=(mk().fit(X[tr],y[tr]).predict(X[te])==y[te]).sum()
    return float(ok/len(y))
X,g=data(ids); out={'coin_flip':{},'windows':int(len(g)),'people':len(ids),'repeats':20}
for name,mk in M.items():
    a=[];b=[]
    for s in range(20):
        lab=np.random.default_rng(s).integers(0,2,len(ids)); y=lab[g]
        a.append(acc(mk,X,y,KFold(10,shuffle=True,random_state=s).split(X))); b.append(acc(mk,X,y,GroupKFold(10).split(X,y,g)))
    out['coin_flip'][name]={'shuffled_mean':round(np.mean(a),3),'shuffled_min':round(min(a),3),'shuffled_max':round(max(a),3),'by_person_mean':round(np.mean(b),3),'by_person_min':round(min(b),3),'by_person_max':round(max(b),3)}
    print(name,out['coin_flip'][name],flush=True)
S=[i for i in ids if P[i]['Group'] in 'AC']; X,g=data(S); y=np.array([int(P[i]['Group']=='A') for i in S])[g]
out['real_labels_nearest_neighbor']={'windows':int(len(y)),'shuffled':round(acc(M['nearest_neighbor'],X,y,KFold(10,shuffle=True,random_state=0).split(X)),3),'by_person':round(acc(M['nearest_neighbor'],X,y,GroupKFold(10).split(X,y,g)),3)}
print(out['real_labels_nearest_neighbor'])
json.dump(out,open('code/scores-v3.json','w'),indent=1)
