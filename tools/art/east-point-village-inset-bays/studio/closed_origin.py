"""Closed physical facade-study origin. No automatic browser, art or input."""
from collections.abc import Mapping
import hashlib,http.server,mimetypes,os,re,stat
from pathlib import Path,PurePosixPath
from types import MappingProxyType
from urllib.parse import urlsplit
from typing import NamedTuple

class File(NamedTuple):
    content:bytes
    mime:str
    sha256:str

def sha(x):return hashlib.sha256(x).hexdigest()

def stable_file(p:Path,data_dir:Path)->bytes:
    assert p.resolve().is_relative_to(data_dir)
    s=p.lstat()
    assert stat.S_ISREG(s.st_mode) and s.st_nlink==1
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK|os.O_CLOEXEC)
    try:
        a=os.fstat(fd)
        key=lambda x:(x.st_dev,x.st_ino,x.st_mode,x.st_size,x.st_nlink,x.st_mtime_ns,x.st_ctime_ns)
        assert key(s)==key(a)
        with os.fdopen(fd,'rb',closefd=False)as f:payload=f.read()
        assert key(a)==key(os.fstat(fd))==key(p.lstat()) and len(payload)==a.st_size
        return payload
    finally:os.close(fd)

def load(root:Path,manifest_hash:str)->Mapping[str,File]:
    d=(root/'dist').resolve(strict=True); assert not (root/'dist').is_symlink()
    j=(root/'BUILD.sha256').read_bytes()
    assert re.fullmatch('[a-f0-9]{64}',manifest_hash)and sha(j)==manifest_hash
    out={}
    for line in j.decode('utf-8').splitlines():
        h,k=line.split('  ',1);assert k.startswith('dist/') and re.fullmatch('[a-f0-9]{64}',h)
        name=k[5:]
        assert name not in out and not name.startswith('/') and not set(name.split('/'))&{'','.','..'} and all(ord(c)>=32 for c in name)
        p=d/name;assert p.resolve(strict=True)==p
        b=stable_file(p,d);assert sha(b)==h
        m={'.js':'text/javascript','.glb':'model/gltf-binary','.gz':'application/gzip','.ktx2':'image/ktx2'}.get(p.suffix)or mimetypes.guess_type(name)[0]or'application/octet-stream'
        out[name]=File(b,m,h)
    disk={str(p.relative_to(d))for p in d.rglob('*')if p.is_file()or p.is_symlink()}
    assert out.keys()==disk and 'index.html'in out and 'model/east-193-inset.glb'in out and 'model/east-193-neutral.glb'in out
    return MappingProxyType(out)

class Origin(http.server.ThreadingHTTPServer):
    def __init__(self, files:Mapping[str,File]):
        self.files=files
        super().__init__(('127.0.0.1',0),Wire)

class Wire(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*_): pass
    def do_GET(self):self.reply(True)
    def do_HEAD(self):self.reply(False)
    def reply(self,body):
        u=urlsplit(self.path)
        path='index.html' if u.path=='/'else u.path.removeprefix('/')
        if u.scheme or u.netloc or u.fragment or '%' in path or path not in self.server.files:
            self.send_error(404);return
        record=self.server.files[path];b=record.content
        n=len(b);end=n-1;start=0;status=200
        ranges=self.headers.get_all('Range',[])
        if ranges:
            p=re.fullmatch(r'bytes=(0|[1-9][0-9]*)-((?:0|[1-9][0-9]*)?)',ranges[0]) if len(ranges)==1 else None
            if p:
                start=int(p[1]);end=min(end,int(p[2]))if p[2]else end
            if not p or not 0<=start<=end<n:
                self.send_response(416);self.send_header('Content-Range',f'bytes */{n}');self.send_header('Content-Length','0');self.end_headers();return
            status=206
        self.send_response(status)
        self.send_header('Cache-Control','no-store');self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Type',record.mime);self.send_header('Content-Length',str(end+1-start))
        if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{n}')
        self.end_headers()
        if body:
            try:self.wfile.write(memoryview(b)[start:end+1])
            except (BrokenPipeError,ConnectionResetError):pass
