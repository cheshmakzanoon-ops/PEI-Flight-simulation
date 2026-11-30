import io,sys,tempfile,unittest
from pathlib import Path
import numpy as np
import census as c
from ranges import Archive,sha
class Admission(unittest.TestCase):
 def testPulseCopies(self):
  o=np.array([(1,11.),(2,12.),(1,11.),(1,12.)],dtype=[('id','<u2'),('gps','<f8')])
  np.testing.assert_array_equal(c.stableSingle(o,['id','gps']),[False,True,False,True])
 def testLockedOldFourEdgesAndLatestOutcome(self):
  nz=c.J('NO-Z-CENSUS.json','787e0c9f274d68b3324c6859962f180da92c2271ab04b74f44d79ab80551a66c')
  self.assertEqual([x['i']for x in nz['rows']],[404,537,554])
  self.assertEqual([x['roofOnlyDensityPassingEdges']for x in nz['rows']],[[0,1,2,3]]*3)
  self.assertEqual([x['roofAndExteriorGroundPassingEdges']for x in nz['rows']],[[3],[1,3],[0,1,3]])
  self.assertTrue(all(x['noRoofZRead'] and not x['preZEavePlanAuthorityAllFourEdgesProspect'] for x in nz['rows']))
class Ranges(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.S={'sourceObjectBytes':70,'etag':'"'+'0'*32+'"','url':'https://example.invalid','headSHA256':sha(b'01234567')}
 def ar(self):
  return Archive(Path(self.tmp.name)/'parts',self.S,b'01234567','irrelevant test seal',12,3,True)
 def guard(self,test,code=206):
  ar=self.ar()
  class Res:
   status_code=code;url=self.S['url']
   headers={'ETag':self.S['etag'],'Content-Range':'bytes 53-54/70','Content-Length':'2',**test}
   raw=io.BytesIO(b'TT')
   def __enter__(self):return self
   def __exit__(self,*a):pass
  class Access:
   def get(self,*a,**k):return Res()
  ar.s=Access();return ar
 def testHeaderLocalAndAbsoluteBounds(self):
  ar=self.ar();self.assertEqual(ar.read(3),b'012');self.assertEqual(ar.tell(),3)
  with self.assertRaises(ValueError):ar.read(70)
  with self.assertRaises(ValueError):ar.range(50,5)
  with self.assertRaises(ValueError):ar.seek(-1)
 def testWrongStatus(self):
  with self.assertRaises(ValueError):self.guard({},200).range(53,2)
 def testWrongRangeOrRevision(self):
  with self.assertRaises(ValueError):self.guard({'Content-Range':'bytes 52-53/70'}).range(53,2)
 def testWrongETag(self):
  with self.assertRaises(ValueError):self.guard({'ETag':'stale'}).range(53,2)
 def testNoHTTPOnCachedExactRange(self):
  ar=self.guard({});ar.seek(53);self.assertEqual(ar.read(2),b'TT')
  self.assertEqual(ar.requests,2);self.assertEqual(ar.range(53,2),b'TT');self.assertEqual(ar.requests,2)
  digest=ar.done()
  self.assertEqual(digest['uniquePayloadBytesIncludingPinnedHeader'],10)
  replay=Archive(ar.root,self.S,b'01234567','irrelevant test seal',12,3,False)
  self.assertEqual(replay.range(53,2),b'TT')
  self.assertEqual(replay.done(),digest)
  (ar.root/'53-54.range').write_bytes(b'NO')
  replay=Archive(ar.root,self.S,b'01234567','irrelevant test seal',12,3,False)
  with self.assertRaises(ValueError):replay.range(53,2)
if __name__=='__main__':unittest.main()
