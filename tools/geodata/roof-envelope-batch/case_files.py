"""Read a predeclared local roof collection. A case can only narrow the workflow."""
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit
import hashlib
import json
import re

def digest(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as io:
        for data in iter(lambda:io.read(1<<20),b''): h.update(data)
    return h.hexdigest()

PINNED_PROTOCOL_SHA="5b99c2841caf8617c9fcf98546d4358cc6de1f5560f0e2fafc508fa3f284e839"
NUMERIC_PROTOCOL_SHA="70cfe78a734cbdba0185fa4f4575aaacf0b970c3112c952841c551094cf7d604"

REGISTERED_CASES = {
    "charlottetown-north-2020": "bf1c2d8017fd2e19a04be334facf2fe77f46eaaba7067ad36e920be9a3d39f7d",
    "souris-waterfront-2020": "d858a38d9c7c267560fa723ecafd6abb0e1cdd628f5e6245d318c4a7c704cc95",
}


def canonical_hash(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def validate_protocol(lock):
    """Case metadata may choose scope but never lower the original admission bar."""
    keys=('points','spatial','author','authorGate','blindGate','after')
    body={key:lock[key] for key in keys}
    wire=json.dumps(body,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()
    if hashlib.sha256(wire).hexdigest()!=NUMERIC_PROTOCOL_SHA:
        raise ValueError('Unapproved changes to calibration membership or held acceptance criteria')

def validate_rim(lock):
    keys=('noRefit','outerInputs','rimGate','terrainAndRaster')
    wire=json.dumps({k:lock[k] for k in keys},sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()
    if hashlib.sha256(wire).hexdigest()!="3e563e85299c1190c0c43b362d8b3b4b76fad6757f8bdb46e07c2df72906b71f":
        raise ValueError('Unapproved change to independent perimeter or terrain constraints')

@dataclass(frozen=True)
class Collection:
    identifier: str
    source_file: str
    source_hash: str
    source_bytes: int
    source_count: int
    native_bounds: tuple
    tile: dict
    excluded: tuple

    @classmethod
    def read(cls, path, lock):
        validate_protocol(lock)
        raw=json.loads(Path(path).read_text()); src=raw['native']; tile=raw['tile']
        if canonical_hash(raw) != REGISTERED_CASES.get(raw['id']):
            raise ValueError('Unregistered source identity or protected-owner membership')
        if raw.get('lockedProtocol')!=PINNED_PROTOCOL_SHA:
            raise ValueError('Unexpected methodology revision')
        u=urlsplit(src['sourceUrl'])
        if not (u.scheme=='https' and u.netloc=='canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com' and
                re.fullmatch(r'/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_\d+_\d+\.copc\.laz',u.path)
                and not u.query and not u.fragment):
            raise ValueError('Unrecognized survey source')
        if not re.fullmatch(r'"[a-f0-9]{32}-[1-9][0-9]*"',src['sourceETag']):
            raise ValueError('Expected pinned multipart ETag from the public object catalogue')
        if not re.fullmatch(r'[a-z0-9-]+\.copc\.laz',src['fileName']) or not re.fullmatch('[0-9a-f]{64}',src['fileSHA256']):
            raise ValueError('Expected local basename and complete source SHA-256')
        native_bounds=src['bounds']
        import math
        if (src['axisEPSG']!=2961 or type(src['count']) is not int or src['count']<=0 or type(src['bytes']) is not int or src['bytes']<=0 or
            len(native_bounds)!=2 or any(len(p)!=2 for p in native_bounds) or not all(math.isfinite(x) for p in native_bounds for x in p) or
            any(not (950.<native_bounds[1][i]-native_bounds[0][i]<1050.) for i in (0,1))):
            raise ValueError('Unexpected source CRS/count/extent')
        identity=[raw['atlasSHA256'],tile['id'],tile['offset'],tile['bytes'],tile['sha256']]
        if identity!=lock['oldStore'] or src['fileSHA256']!=lock['nativeCOPCSHA256'] or raw['protected']!=lock['excludedBeforeData']:
            raise ValueError('Source case and predeclared lock disagree')
        if sorted(set(raw['protected']))!=raw['protected'] or any(type(k) is not int or not 0<=k<tile['count'] for k in raw['protected']):
            raise ValueError('Invalid protected owner rows')
        return cls(raw['id'],src['fileName'],src['fileSHA256'],src['bytes'],src['count'],
                   tuple(tuple(a) for a in native_bounds),tile,tuple(raw['protected']))

    def local_source(self,directory):
        p=Path(directory)/self.source_file
        if p.stat().st_size!=self.source_bytes or digest(p)!=self.source_hash:
            raise ValueError('Local point cloud does not match its frozen contract')
        return p
