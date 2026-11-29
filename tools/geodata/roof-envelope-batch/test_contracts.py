"""Run: python -m unittest discover -s tools/geodata/roof-envelope-batch -p 'test_*.py' -v"""
import copy
import json
import tempfile
import unittest
from pathlib import Path

from case_files import Collection, REGISTERED_CASES, canonical_hash, digest, validate_protocol, validate_rim

HERE = Path(__file__).resolve().parent
BASE = HERE.parent/'tignish-roof'
def read(path):
    return json.loads(path.read_text())

def locked_for(case):
    lock = read(BASE/'LOCK.json')
    t = case['tile']
    lock.update(oldStore=[case['atlasSHA256'],t['id'],t['offset'],t['bytes'],t['sha256']],
                nativeCOPCSHA256=case['native']['fileSHA256'],excludedBeforeData=case['protected'])
    return lock

class FrozenCases(unittest.TestCase):
    def test_the_only_registered_collections(self):
        cases = sorted((HERE/'cases').glob('*.json'))
        self.assertEqual(len(cases),len(REGISTERED_CASES))
        for path in cases:
            data = read(path)
            loaded = Collection.read(path,locked_for(data))
            self.assertEqual(canonical_hash(data),REGISTERED_CASES[loaded.identifier])
            self.assertEqual(tuple(sorted(set(loaded.excluded))),loaded.excluded)

    def test_case_cannot_remove_a_known_owner_or_substitute_origin(self):
        case = read(HERE/'cases/charlottetown.json')
        with tempfile.TemporaryDirectory() as temp:
            f = Path(temp)/'case.json'
            for change in ('protected','url','hash','origin','host','path','size','tile'):
                data=copy.deepcopy(case); n=data['native']
                if change=='protected': data['protected'].pop()
                elif change=='url': n['sourceUrl'] += '?extra=1'
                elif change=='origin': n['bounds'][0][0] += 1
                elif change=='host': n['sourceUrl'] = n['sourceUrl'].replace('amazonaws.com','example.invalid')
                elif change=='path': n['fileName'] = '../unregistered.laz'
                elif change=='size': n['bytes'] -= 1
                elif change=='tile': data['tile']['count'] += 1
                else: n['fileSHA256']='0'*64
                f.write_text(json.dumps(data))
                with self.subTest(change=change), self.assertRaises(ValueError):
                    Collection.read(f,locked_for(data))

    def test_no_numeric_overrides(self):
        lock=read(BASE/'LOCK.json')
        validate_protocol(lock)
        changed=copy.deepcopy(lock); changed['blindGate']['override']=True
        with self.assertRaises(ValueError):validate_protocol(changed)
        changed=copy.deepcopy(lock);changed['spatial']={'membership':'random points'}
        with self.assertRaises(ValueError):validate_protocol(changed)

    def test_rim_separate_and_frozen(self):
        rim=read(BASE/'RIM-LOCK.json');validate_rim(rim)
        rim['rimGate']['eachCornerWitnessMaxM']+=.01
        with self.assertRaises(ValueError):validate_rim(rim)

    def test_source_is_local_but_not_interchangeable(self):
        file=HERE/'cases/souris.json';src=Collection.read(file,locked_for(read(file)))
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp)/src.source_file;p.write_bytes(b'not the registered point survey')
            with self.assertRaises(ValueError):src.local_source(temp)

    def test_both_raster_bands_for_both_survivors_are_sealed(self):
        reg=read(HERE/'fixtures/registration.json')
        self.assertEqual(sorted(reg['rows']),['19','343'])
        self.assertEqual(digest(HERE/'fixtures/registration.json'),
                         'bbba504a4ad1c5ad8fc68e39f7580f6e3f6d5cc5784e4a5002da54b553f55501')
        for row,spec in reg['rows'].items():
            self.assertEqual(sorted(spec['sha256']),['dsm','dtm'])
            for k,expected in spec['sha256'].items():
                self.assertEqual(digest(HERE/'fixtures'/row/(k+'.tif')),expected)
if __name__=='__main__':unittest.main()
