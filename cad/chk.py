import sys; sys.path.insert(0,'.')
from t import build; from aegis import check
lite='--lite' in sys.argv; sys.argv=[a for a in sys.argv if a!='--lite']; m=build(lite)
print('LATCH',check.latch(m)); print('WOBBLE',check.wobble(m))
for x in check.engagement(m): print('SCREW',x)
print('FLOATING',check.floating(m))
h=check.collisions(m,sys.argv[1] if len(sys.argv)>1 else None); print(len(h),'clashes')
