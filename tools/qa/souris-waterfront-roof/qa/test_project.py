import numpy as np
from capture import footprint,WIDTH,HEIGHT

I=np.eye(4).T.ravel().tolist()

def run():
    xyz=lambda x,y:(2*x/WIDTH-1,1-2*y/HEIGHT,0)
    context={'P':I,'V':I}
    m=footprint(context,[[xyz(500.6,350.6),xyz(502.35,350.6),xyz(500.6,352.35)]])
    assert m[350,500] and m[351,501] and m[350,502] and m[352,500]
    assert not m[352,502] and not m[349,499] and not m[353,500]
    moved=lambda tri: [tuple(np.asarray(v)+np.array([20/WIDTH,0,0])) for v in tri]
    tri=[xyz(500.6,350.6),xyz(502.35,350.6),xyz(500.6,352.35)]
    both=footprint(context,[tri,moved(tri)])
    assert m.sum()==6 and both.sum()==12 and np.all(both|~m)
    bad=[0.0]*16
    try:footprint({'P':bad,'V':I},[[xyz(500.6,350.6),xyz(502.35,350.6),xyz(500.6,352.35)]])
    except ValueError:pass
    else:raise AssertionError('degenerate/invalid clip not held')
    print('PASS: exact source triangle intersects six physical native pixel squares; no box-only spill; invalid clip rejected')

if __name__=='__main__':run()
