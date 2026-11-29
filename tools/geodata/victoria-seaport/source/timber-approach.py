"""Check the historic approach corridor using the existing pulse split.

Run locate.py first. Uses a floor-labelled corridor, not an assertion that all
class-2 returns were wood or that the old grade is the active virtual grade.
"""
import argparse
import json
from pathlib import Path
import numpy as np

p = argparse.ArgumentParser()
p.add_argument('working', type=Path)
a = p.parse_args()
d = np.load(a.working / 'split.npz')
origin = np.array([462297.088356262, 5117957.117441715])
theta = np.deg2rad(26.15)
front = (-np.cos(theta), -np.sin(theta))
right = (-front[1], front[0])
bands = [2.53, 3.5, 4.5, 5.5, 6.5, 7.5, 8.04]


def corridor(role):
    source = d[role]
    t = (source[:, :2] - origin) @ front
    u = (source[:, :2] - origin) @ right
    inside = (t >= bands[0]) & (t <= bands[-1]) & (abs(u) <= .805) & (source[:, 3] == 2)
    return t[inside], u[inside], source[inside, 2]


def section(t, u):
    return np.c_[np.ones(len(t)), np.maximum(0, t - 4.55), u]


author_t, author_u, author_z = corridor('author')
coefficient, *_ = np.linalg.lstsq(section(author_t, author_u), author_z, rcond=None)
summary = {}
for role in ['author', 'held']:
    t, u, z = corridor(role)
    delta = section(t, u) @ coefficient - z
    count = np.histogram(t, bins=bands)[0].tolist()
    errors = np.percentile(abs(delta), [50, 90, 100]).tolist()
    i = int(abs(delta).argmax())
    summary[role] = {'returns': len(t), 'bands': count, 'absoluteErrorsM': errors,
                     'worstAt': {'t': float(t[i]), 'u': float(u[i]), 'sourceZ': float(z[i])}}
    if not all(count):
        raise ValueError('One or more approach intervals have no independent low return')
if summary['author']['returns'] != 18 or summary['held']['returns'] != 25:
    raise ValueError('Wrong pinned pulse split')
if not (.04 < summary['held']['absoluteErrorsM'][1] < .08):
    raise ValueError('The held corridor no longer matches the limited interpretation')
print(json.dumps({'axisCoefficients': coefficient.tolist(), 'groups': summary}, indent=2))
