"""Source-free check: a sub-fade sample cannot borrow an aperture in another grid cell."""
from fractions import Fraction as Q
from itertools import product
from pathlib import Path
import json

# Original procedural shader's x/y support, not a survey or the detached arm's
# falloff. Fractions retain exact shader constants in this algebraic check.
ROLES = {
    'glass': (('0.17', '0.79'), ('0.23', '0.82')),
    'reveal': (('0.145', '0.815'), ('0.19', '0.24')),
    'sill': (('0.135', '0.84'), ('0.81', '0.86')),
    'mullion': (('0.465', '0.495'), ('0.25', '0.80')),
}
WIDTH_FULL = Q('0.14')
WIDTH_OFF = Q('0.20')
MARGINS = {}
for name, axes in ROLES.items():
    x, y = ((Q(a), Q(b)) for a,b in axes)
    margin = min(x[0], y[0], 1-x[1], 1-y[1])
    assert margin > WIDTH_OFF/2
    MARGINS[name] = str(float(margin))

def band(w, lo, hi, centre):
    def area(p):
        i = p//1
        return i*(hi-lo) + max(0, min(p-i-lo, hi-lo))
    return (area(centre+w/2)-area(centre-w/2))/w

def nonperiodic(w, lo, hi, centre):
    return max(0,min(hi, centre+w/2) - max(lo, centre-w/2))/w

probed = 0
for bounds, width_hundredths, center_hundredths in product(
    (a for pair in ROLES.values() for a in pair), range(1, 21), range(101)):
    lo, hi = map(Q, bounds)
    w = Q(width_hundredths,100)
    p = Q(center_hundredths,100)
    assert band(w,lo,hi,p)==nonperiodic(w,lo,hi,p)
    probed += 1

def gain(w):
    t=max(Q(0),min(Q(1),(w-WIDTH_FULL)/(WIDTH_OFF-WIDTH_FULL)))
    return 1-t*t*(3-2*t)

gains = [gain(Q(s,1000)) for s in range(101,240)]
assert gain(WIDTH_FULL)==1 and gain(WIDTH_OFF)==0
assert all(a>=b for a,b in zip(gains,gains[1:]))
print(json.dumps({
  'check': 'Separate mathematical support, not a renderer result',
  'halfMaximumGridFootprint': '.10',
  'minimumDistanceToPassiveCellBoundaryByRole': MARGINS,
  'exactAxisRoleSamples': probed,
  'gainAt14': '1',
  'gainAt20': '0',
  'gainNonincreasing': True,
}, indent=2))
