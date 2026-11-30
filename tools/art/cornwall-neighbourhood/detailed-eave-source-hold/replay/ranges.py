"""Small exact 206s only, fail closed. Every non-header byte is hash registered."""
from pathlib import Path
from hashlib import sha256
import io,json,time,re
import requests
def sha(b):return sha256(b).hexdigest()
def get(p,h=None):
 p=Path(p)
 if not p.is_file() or p.is_symlink():raise ValueError('expected physical regular file: '+str(p))
 b=p.read_bytes()
 if h and sha(b)!=h:raise ValueError('hash mismatch: '+str(p))
 return b
def J(p,h=None):return json.loads(get(p,h))
class Archive:
 def __init__(self,root,source,head,plan,bytesMax,reqMax,acquire):
  self.root,self.source,self.head,self.plan=root,source,head,plan
  self.size=source['sourceObjectBytes']
  self.etag=source['etag']
  self.url=source['url']
  if not re.fullmatch(r'"[0-9a-f]{32}(?:-[1-9][0-9]*)?"',self.etag):raise ValueError('not strong exact ETag')
  if sha(head)!=source['headSHA256']:raise ValueError('wrong source header')
  self.M,self.rows={},{}
  self.deadline=time.monotonic()+240.
  self.maxB,self.maxR=bytesMax,reqMax
  self.pos,self.completed,self.requests=0,len(head),1
  self.auth=None
  if acquire:
   root.mkdir(exist_ok=False)
   self.s=requests.Session()
  else:
   self.auth=J(root/'RANGES.json')
   if self.auth['planSHA256']!=plan or self.auth['url']!=self.url:raise ValueError('wrong bounded source')
 def tell(self):return self.pos
 def seek(self,x,w=io.SEEK_SET):
  if w not in (0,1,2):raise ValueError('wrong seek')
  self.pos=x+(0 if w==0 else self.pos if w==1 else self.size)
  if not (0<=self.pos<=self.size):raise ValueError('invalid seek')
  return self.pos
 def read(self,n):
  if n==0:return b''
  x=self.pos
  b=self.range(x,n)
  self.pos+=n
  return b
 def range(self,a,n):
  if type(a) is not int or type(n) is not int or not (0<=a<self.size and 0<n<=4_000_000 and a+n<=self.size):raise ValueError('absolute per-read source bounds')
  end=a+n-1
  if end<len(self.head):return self.head[a:end+1]
  key=f'{a}-{end}.range';status=f'bytes {a}-{end}/{self.size}'
  if key in self.M:return self.M[key]
  if self.completed+n>self.maxB or self.requests>=self.maxR:raise ValueError('absolute aggregate bounded-source budget')
  self.requests+=1
  if self.auth:
   i=self.auth['fetchedRanges'][key]
   if i['bytes']!=n or i['contentRange']!=status:raise ValueError('archive range authority changed')
   body=get(self.root/key,i['sha256'])
  else:
   if self.deadline<=time.monotonic():raise TimeoutError('bounded source deadline')
   with self.s.get(self.url,timeout=(12,22),stream=True,allow_redirects=False,headers={
     'Range':f'bytes={a}-{end}','If-Match':self.etag,'Accept-Encoding':'identity','Cache-Control':'no-cache'})as r:
    if (r.status_code!=206 or r.url!=self.url or r.headers.get('ETag')!=self.etag or r.headers.get('Content-Range')!=status
        or r.headers.get('Content-Length')!=str(n) or r.headers.get('Content-Encoding','identity')!='identity'):
     raise ValueError(f'Unqualified official response {r.status_code}: {r.headers.get("Content-Range")} vs {status}')
    body=r.raw.read(n+1)
   if len(body)!=n:raise ValueError('short source range')
   (self.root/key).write_bytes(body)
  if len(body)!=n:raise ValueError('wrong archive range length')
  self.rows[key]={'bytes':n,'contentRange':status,'sha256':sha(body)}
  self.completed+=n;self.M[key]=body
  return body
 def done(self):
  proof={'planSHA256':self.plan,'url':self.url,'etag':self.etag,'sourceObjectBytes':self.size,'headerSHA256':sha(self.head),
   'uniqueRequestsIncludingPinnedHeader':self.requests,'uniquePayloadBytesIncludingPinnedHeader':self.completed,'fetchedRanges':self.rows}
  if self.auth:
   if proof!=self.auth or {p.name for p in self.root.iterdir()}!=set(self.rows)|{'RANGES.json'}:raise ValueError('archive range closure mismatch')
  else:(self.root/'RANGES.json').write_text(json.dumps(proof,indent=2)+'\n')
  return proof
