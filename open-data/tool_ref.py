# Reference for the in-browser "check your own test" tool. Spec is in TOOL-SPEC.md.
import numpy as np, csv, json, sys
def load(path):
    rows=list(csv.reader(open(path))); hdr=rows[0]; rows=rows[1:]
    person=[r[0] for r in rows]; label=[r[1] for r in rows]; X=np.array([[float(v) for v in r[2:]] for r in rows])
    pid={}; 
    for p in person: pid.setdefault(p,len(pid))
    g=np.array([pid[p] for p in person]); labs=sorted(set(label)); y=np.array([labs.index(l) for l in label])
    return X,y,g,len(pid),labs
def nn_acc(X,y,fold):
    ok=0
    for f in range(10):
        te=fold==f; tr=~te
        if te.sum()==0 or tr.sum()==0: continue
        mu=X[tr].mean(0); sd=X[tr].std(0); sd[sd==0]=1
        A=(X[tr]-mu)/sd; B=(X[te]-mu)/sd
        d=(B**2).sum(1)[:,None]-2*B@A.T+(A**2).sum(1)[None,:]
        ok+=(y[tr][d.argmin(1)]==y[te]).sum()
    return ok/len(y)
def coin(k,r): return (((k*2654435761 + r*40503) & 0xFFFFFFFF) >> 7) & 1
def check(path,repeats=5):
    X,y,g,P,labs=load(path); n=len(y); shuf=np.arange(n)%10; byp=g%10
    out={'rows':n,'people':P,'features':X.shape[1],'labels':labs,'real':{'shuffled':round(float(nn_acc(X,y,shuf)),4),'by_person':round(float(nn_acc(X,y,byp)),4)},'coin_flip':[]}
    for r in range(repeats):
        yc=np.array([coin(k,r) for k in range(P)])[g]
        out['coin_flip'].append({'repeat':r,'shuffled':round(float(nn_acc(X,yc,shuf)),4),'by_person':round(float(nn_acc(X,yc,byp)),4)})
    out['coin_flip_mean']={'shuffled':round(float(np.mean([c['shuffled'] for c in out['coin_flip']])),4),'by_person':round(float(np.mean([c['by_person'] for c in out['coin_flip']])),4)}
    return out
if __name__=='__main__': print(json.dumps(check(sys.argv[1]),indent=1))
