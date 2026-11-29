"""Offline procedural fixtures only. Run with /usr/bin/python3 -B -m unittest -v test_evaluator."""
import argparse, json, shutil, struct, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np
import evaluate, model, source, score

def mocked_pair():
    """Two 64 native+metric slots per parent, plus three legitimate native contributors to one UTM bin."""
    obj={'windows':[],'rows':[]}
    for q in model.words:
        for f in ('A','B'):
            o=len(obj['windows'])
            obj['windows'].append({'window':o,'fold':f,'parent':q,'eligibleMetricBins':64, 'qualifiedNativeCells':(66 if o==0 else 64)})
            for k in range(64):
                obj['rows'].append([o,3*k,k,o,o])
                if k==0 and o==0:
                    obj['rows']+=[[o,1,k,o,o],[o,2,k,o,o]]
    obj['uniqueNativeCells']=len(obj['rows'])
    obj['uniqueMetricBins']=len({(r[2],r[3])for r in obj['rows']})
    raw=np.full(len(obj['rows']),123.25,dtype='<f4')
    p=np.column_stack([raw.astype(float)+1.25,raw.astype(float)-.08])
    return obj,p,raw

class Geometry(unittest.TestCase):
    def test_two_closed_triangles_and_game_lift_only(self):
        x=np.array([0.,.125,.5,.5,.74,1.]);z=np.array([0.,.875,.5,0.,.9,1.])
        a,b,c,d=[[u,11.0+.12+u*.13-v*.21,v]for u,v in ((0,0),(1,0),(0,1),(1,1))]
        aa=[[a,c,b],[c,d,b]]
        y=model.barycentric(aa,x,z)
        self.assertTrue(np.max(np.abs((y-model.lift)-(11.+x*.13-z*.21)))<1e-12)
        with self.assertRaises(ValueError):model.barycentric(aa,np.array([5.]),np.array([5.]))
        with self.assertRaises(ValueError):model.barycentric([[a,b,c],[c,d,b]],x,z)
        wrong=[c.copy(),d.copy(),b.copy()];wrong[0][1]+=.01
        with self.assertRaises(ValueError):model.barycentric([aa[0],wrong],x,z)
    def test_old_rim_exact_inside_refinement(self):
        old=[[0,2,1],[2,3,1]]
        new=[[0,2,4],[2,3,4],[3,1,4],[1,0,4]]
        self.assertEqual(model.open_edges(old),model.open_edges(new))
        self.assertNotEqual(model.open_edges(old),model.open_edges([[0,2,4],[2,3,4],[4,3,1]]))
    def test_pinned_transforms_offline_are_invertible(self):
        x,y=2374100.5,297500.5
        z=model.t(model.M).transform(x,y,errcheck=True)
        self.assertLess(abs(z[0]-479650.23111551016),1e-6)
        self.assertLess(abs(z[1]-5121958.941391609),1e-6)
        rx,ry=model.t(model.R).transform(*z,errcheck=True)
        self.assertLess(abs(rx-x)+abs(ry-y),1e-5)

class Stats(unittest.TestCase):
    def test_reference_bins_exact_and_aggregate_no_raw_words(self):
        obj,p,raw=mocked_pair()
        p[1,1]+=10;p[2,1]-=4
        result=score.compare(obj,p,raw,np.ones(len(p),np.uint8))
        self.assertTrue(result['decision'].startswith('PASS'))
        self.assertEqual(result['summary']['validNativeCells'],2434)
        self.assertEqual(result['summary']['pairedMetricBins'],2432)
        self.assertAlmostEqual(result['bothModelsSameReference']['candidate']['medianSignedM'],-.08)
        self.assertAlmostEqual(result['bothModelsSameReference']['old']['absoluteP90M'],1.25)
        self.assertNotIn('123.25',json.dumps(result))
        self.assertNotIn('nativeRow',json.dumps(result))
    def test_window_faithful_nodata_counts_and_anti_drop(self):
        obj,p,z=mocked_pair()
        z[10:18]=model.native_nodata
        r=score.compare(obj,p,z,np.ones(len(p),np.uint8))
        self.assertTrue(r['checks']['nativeCoverageGlobal'])
        self.assertFalse(r['checks']['nativeCoverageFloorInEachOriginalWindow'])
        self.assertEqual(r['originalWindowsCountsOnly'][0]['nativeNoData'],8)
        self.assertEqual(r['originalWindowsCountsOnly'][0]['plannedNativePixels'],66)
        self.assertTrue(r['decision'].startswith('HOLD'))
        z=z[:10]
        with self.assertRaises(ValueError):score.compare(obj,p,z,np.ones(len(p),np.uint8))
    def test_error_floor_percent_gate_and_single_parent_regression(self):
        obj,p,z=mocked_pair(); m=np.array(obj['rows'])[:,4]<2
        p[m,1]=z[m]+1.45
        a=score.compare(obj,p,z,np.ones(len(p),np.uint8))
        self.assertTrue(a['checks']['candidateAbsoluteP90'])
        self.assertFalse(a['checks']['noPerParentMAERegression'])
        p[:,1]=z+.41
        a=score.compare(obj,p,z,np.ones(len(p),np.uint8))
        self.assertFalse(a['checks']['candidateAbsoluteP90'])
        self.assertFalse(a['checks']['candidateSignedMedianBias'])
        self.assertTrue(a['checks']['candidateRelativeP90'])
        p[:]=z[:,None]
        a=score.compare(obj,p,z,np.ones(len(p),np.uint8))
        self.assertFalse(a['checks']['candidateRelativeP90'])
    def test_malformed_and_duplicate_not_nodata(self):
        obj,p,z=mocked_pair();z[5]=np.nan
        with self.assertRaises(ValueError):score.compare(obj,p,z,np.ones(len(p),np.uint8))
        z[5]=0.
        with self.assertRaises(ValueError):score.compare(obj,p,z.astype(float),np.ones(len(p),np.uint8))
        obj['rows'][3]=obj['rows'][2]
        with self.assertRaises(ValueError):score.compare(obj,p,z,np.ones(len(p),np.uint8))

    def test_mixed_remains_mixed_after_nodata_never_leaks_values(self):
        obj,p,z=mocked_pair();mask=np.ones(len(z),dtype=np.uint8)
        mask[1]=2
        z[1]=model.native_nodata # only planned taper contribution goes missing
        r=score.compare(obj,p,z,mask)
        self.assertEqual(r['strata']['mixed'],{'plannedMetricBins':1,'paired1mBins':1})
        self.assertEqual(r['strata']['core']['plannedMetricBins'],2431)
        self.assertEqual(r['strata']['taper']['paired1mBins'],0)
        self.assertTrue(r['decision'].startswith('PASS'))
        with self.assertRaises(ValueError):score.compare(obj,p,z,mask[:-1])


class MockResponse:
    def __init__(self,at,n,status=206,override=None,body=None):
        self.status_code=status
        self.headers={'Content-Range':f'bytes {at}-{at+n-1}/{source.SIZE}','Content-Length':str(n),'ETag':source.TAG}
        self.headers.update(override or {})
        self.raw=self;self.body=body if body is not None else b'x'*n;self.reads=[]
    def read(self,n,decode_content):
        assert not decode_content
        self.reads.append(n)
        return self.body[:n]
    def __enter__(self):return self
    def __exit__(self,*args):return False

class MockSession:
    def __init__(self,*responses):
        self.responses=list(responses);self.calls=[]
    def get(self,url,**kw):
        self.calls.append((url,kw))
        return self.responses.pop(0)

class Custody(unittest.TestCase):
    def test_strict_transport_without_retry(self):
        a=MockSession(MockResponse(0,8))
        r=source.Stream(a)
        self.assertEqual(r.read(0,8,'dry fixture'),b'x'*8)
        self.assertEqual(a.calls[0][0],source.URL)
        self.assertFalse(a.calls[0][1]['allow_redirects'])
        self.assertEqual(a.calls[0][1]['headers']['If-Match'],source.TAG)
        with self.assertRaises(ValueError):r.read(0,8,'never replay same range')
        with self.assertRaises(ValueError):r.read(-4,8,'never escape object')
        with self.assertRaises(ValueError):r.read(100,source.MAX_WIRE,'charge prior to request')
        self.assertEqual(len(a.calls),1)
        self.assertEqual(r.attempted,8)
        self.assertEqual(a.calls[0][1]['headers']['Connection'],'close')
    def test_invalid_body_refused_and_budget_counted(self):
        for a in [MockResponse(0,8,status=200),MockResponse(0,8,status=307),
          MockResponse(0,8,override={'ETag':'WRONG'}),MockResponse(0,8,override={'Content-Encoding':'gzip'}),
          MockResponse(0,8,override={'Content-Range':'wrong'}),MockResponse(0,8,override={'Content-Length':'7'}),
          MockResponse(0,8,body=b'x'),MockResponse(0,8,override={'Transfer-Encoding':'chunked'}),
          MockResponse(0,8,override={'Transfer-Encoding':'identity'})]:
            s=source.Stream(MockSession(a))
            with self.assertRaises(ValueError):s.read(0,8,'original invalid fixture')
            self.assertEqual(s.attempted,8)
            self.assertEqual(s.logs,[])
            self.assertEqual(s.count,1)
            self.assertTrue(a.reads in ([],[8]))
            if 'Transfer-Encoding' in a.headers:self.assertEqual(a.reads,[])
    def test_wrong_header_or_unregistered_blocks_no_value_bodies(self):
        r=source.Stream(MockSession(MockResponse(0,8192)))
        with self.assertRaises(ValueError):source.SignedHeader(r).read(0,8192,'wrong content')
        self.assertEqual(r.count,1)
        with self.assertRaises(ValueError):source.SignedHeader(r).read(0,8191,'wrong header request')
        a,b=source.EXACT_TILES;i=3328;j=661072
        Q=[]
        for k,at in [(a,1000000),(b,1000005)]:
            Q.extend([MockResponse(i+8*k,8,body=struct.pack('<Q',at)),
                      MockResponse(j+4*k,4,body=struct.pack('<I',12))])
        m=source.Stream(MockSession(*Q))
        with self.assertRaises(ValueError):source.tile_ranges([a,b+1],{324:(0,0,i),325:(0,0,j)},m)
        self.assertEqual(m.count,0)
        with self.assertRaises(ValueError):source.tile_ranges([a,b],{324:(0,0,i),325:(0,0,j)},m)
        self.assertEqual(m.count,4)
    def test_original_lzw_rehousing_only_copies_registered_words(self):
        from osgeo import gdal
        gdal.UseExceptions()
        with tempfile.TemporaryDirectory() as where:
            f=Path(where)/'procedural-native.tif'
            a=(np.arange(512,dtype='<f4')[:,None]*.125
               +np.arange(512,dtype='<f4')[None,:]*.015625)
            h=gdal.GetDriverByName('GTiff').Create(str(f),512,512,1,gdal.GDT_Float32,
                              options=['COMPRESS=LZW','PREDICTOR=1','TILED=YES','BLOCKXSIZE=512','BLOCKYSIZE=512'])
            h.GetRasterBand(1).WriteArray(a);h=None
            h=gdal.Open(str(f));b=h.GetRasterBand(1)
            off=int(b.GetMetadataItem('BLOCK_OFFSET_0_0','TIFF'));n=int(b.GetMetadataItem('BLOCK_SIZE_0_0','TIFF'));b=None;h=None
            w=f.read_bytes()[off:off+n]
            r=[(0,0),(64,63),(511,511)]
            data=source.exact_selected_pixels(w,r)
            self.assertEqual(data,np.array([a[i,j]for i,j in r],dtype='<f4').tobytes())
            with self.assertRaises(ValueError):source.exact_selected_pixels(w,[(512,0)])
            with self.assertRaises(ValueError):source.exact_selected_pixels(w,[r[0],r[0]])
    def test_no_authority_never_opens_a_network_session(self):
        with tempfile.TemporaryDirectory() as where,patch('requests.Session',side_effect=AssertionError('no request during refusal'))as fail:
            d=Path(where).resolve();permit=d/evaluate.AUTHORITY;permit.write_text('{}')
            a=argparse.Namespace(approval_sha256=model.sha(permit.read_bytes()))
            with patch.object(evaluate,'D',d),self.assertRaises(ValueError):evaluate.run(a)
            self.assertFalse(fail.called)
            self.assertFalse((d/evaluate.RESULT_DIR).exists())
    def test_copied_identical_authority_hash_cannot_open_another_workspace(self):
        with tempfile.TemporaryDirectory()as where,patch('requests.Session',side_effect=AssertionError('refused before requests'))as fail:
            p=Path(where).resolve();d=p/'canonical';c=p/'copy';d.mkdir();c.mkdir()
            with patch.object(evaluate,'D',d):
                ws=evaluate.canonical_workspace()
            auth={'schema':1,'purpose':'queens-15-16-original-cog-consistency-exactly-once',
             'authority':'root-to-independent-evaluator','ready':True,'noRetry':True,
             'dataSharesOnly':'aggregate','manifestSHA256':'a'*64,'geometrySHA256':model.mesh_pin,
             'nativePlanSHA256':evaluate.PLAN,'policySHA256':evaluate.RULE,'actualOldSHA256':evaluate.LIVE,
             'independentOldSHA256':evaluate.REVIEW,**ws}
            original=d/evaluate.AUTHORITY;replica=c/evaluate.AUTHORITY
            original.write_bytes(model.normalized(auth));shutil.copyfile(original,replica)
            a=argparse.Namespace(approval_sha256=model.sha(original.read_bytes()))
            with patch.object(evaluate,'D',c),self.assertRaisesRegex(ValueError,'not a copy'):evaluate.run(a)
            self.assertEqual(model.sha(replica.read_bytes()),a.approval_sha256)
            self.assertFalse(fail.called)
            self.assertFalse((c/evaluate.USED).exists())
    def test_canonical_sentinel_non_bypass_and_no_output_alternative(self):
        with tempfile.TemporaryDirectory()as where:
            d=Path(where).resolve()
            with patch.object(evaluate,'D',d):
                q=evaluate.claim_once('a'*64)
                self.assertEqual(q,d/evaluate.RESULT_DIR)
                self.assertTrue((d/evaluate.USED).is_file())
                shutil.rmtree(q)
                with self.assertRaises(ValueError):evaluate.claim_once('a'*64)
                with self.assertRaises(ValueError):evaluate.claim_once('b'*64)
            # Alternate path or link cannot be admitted as a canonical existing script/permission file.
            f=d/'decoy';f.write_text('{}');(d/evaluate.AUTHORITY).symlink_to(f)
            with patch.object(evaluate,'D',d),self.assertRaises(ValueError):evaluate.anchored_existing(evaluate.AUTHORITY)

if __name__=='__main__':unittest.main(verbosity=2)
