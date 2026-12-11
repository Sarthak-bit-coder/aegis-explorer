import sys,time; sys.path.insert(0,'.')
from aegis.core import *; from aegis import dock, module
def build(lite=False):
    m=Model()
    for f in (dock.frame,dock.lift,dock.carriage,dock.carousel,dock.electronics,dock.release,dock.guides,dock.panels,module.lite if lite else module.module,module.mount): f(m)
    module.saddle(m,'x10'); module.saddle(m,'m4td',False); module.saddle(m,'any',False)
    if not lite: module.basket(m)
    return m
if __name__=='__main__':
    t=time.time(); m=build()
    for p in m.parts.values():
        n=len(p.solid.solids())
        if n!=1 or not p.solid.is_valid: print('!!',p.id,n,p.solid.is_valid,[round(s.volume) for s in p.solid.solids()])
    print(len(m.parts),len(m.fix),round(time.time()-t))
