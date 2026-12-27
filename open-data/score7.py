import numpy as np,csv,json
def ident(tr,te,ytr,yte):
    f=lambda x:x.reshape(len(x),-1); tr=f(tr);te=f(te)
    mu=tr.mean(0); sd=tr.std(0); sd[sd==0]=1; A=(tr-mu)/sd; B=(te-mu)/sd
    d=(B**2).sum(1)[:,None]-2*B@A.T+(A**2).sum(1)[None,:]
    return [int((ytr[d.argmin(1)]==yte).sum()),int(len(yte))]
EDGE={'Fp1','Fp2','F7','F8','T3','T4','T5','T6','T7','T8','P7','P8'}
def run(tr,te,ytr,yte,chs):
    inner=[i for i,c in enumerate(chs) if c not in EDGE]
    return {'people':int(ytr.max()+1),'inner_wires':[chs[i] for i in inner],
     '1_all':ident(tr,te,ytr,yte),'2_no_gamma':ident(tr[:,:,:4],te[:,:,:4],ytr,yte),
     '3_no_edge_wires':ident(tr[:,inner],te[:,inner],ytr,yte),
     '4a_no_gamma_no_edge':ident(tr[:,inner][:,:,:4],te[:,inner][:,:,:4],ytr,yte),
     '4b_no_gamma_no_beta_no_edge':ident(tr[:,inner][:,:,:3],te[:,inner][:,:,:3],ytr,yte)}
R=np.load('code/rel.npz'); ids=sorted(R.files); chs=['Fp1','Fp2','F3','F4','C3','C4','P3','P4','O1','O2','F7','F8','T3','T4','T5','T6','Fz','Cz','Pz']
tr=[];te=[];ytr=[];yte=[]
for k,i in enumerate(ids):
    w=R[i];n=len(w);a=int(round(n*0.4));b=n-a;tr.append(w[:a]);te.append(w[b:]);ytr+=[k]*a;yte+=[k]*(n-b)
out={'dementia':run(np.concatenate(tr),np.concatenate(te),np.array(ytr),np.array(yte),chs)}
rows=list(csv.reader(open('code/second-dataset-windows.csv')));chs2=[h[:-6] for h in rows[0][2::5]];per={}
for r in rows[1:]: per.setdefault(r[0],[]).append([float(v) for v in r[2:]])
W=[np.array(v).reshape(-1,len(chs2),5) for v in per.values()];y=np.repeat(np.arange(len(W)),12)
out['parkinsons']=run(np.concatenate([w[:12] for w in W]),np.concatenate([w[18:] for w in W]),y,y,chs2)
json.dump(out,open('code/scores-v7.json','w'),indent=1)
for d,v in out.items():
    print(d,v['people'],v['inner_wires'])
    for k,x in v.items():
        if isinstance(x,list) and len(x)==2 and isinstance(x[0],int): print('  ',k,x,round(100*x[0]/x[1],2))
