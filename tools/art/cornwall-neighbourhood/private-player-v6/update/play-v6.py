"""Run a verified PEI Flight Sim update beside the original playtest ZIP."""
import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
import webbrowser
from zipfile import ZipFile

HERE=Path(__file__).resolve().parent
BASE_NAME='PEI Flight Sim - Kensington Playtest.zip'
BASE_SHA='18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
V6_STATIC='6e2f4d67f2b799a8779ab2775eb52b6fc503cd63666694070b491da191880d0b'
URL_QUERY='?departure=cornwall-roof-low&cornwallRoof={}&sceneryObserver'
KENSINGTON='?departure=kensington-broadway-low&terrainLookout=port&portBuildings={}&sceneryObserver'
BROADWAY='?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver'
MIME={'.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.gz':'application/gzip'}
def sha(data):
 return hashlib.sha256(data).hexdigest()
def file_hash(path):
 h=hashlib.sha256()
 with path.open('rb')as f:
  while True:
   b=f.read(1024*1024)
   if not b:break
   h.update(b)
 return h.hexdigest()
def site(base):
 if not base.is_file() or file_hash(base)!=BASE_SHA:
  raise ValueError('Select the original Kensington Playtest ZIP, not another build or an extracted folder.')
 with ZipFile(base)as stock,ZipFile(HERE/'assets-v6.zip')as update:
  asset=json.loads(update.read('ASSETS.json'))
  if not isinstance(asset,dict) or sha(json.dumps(asset,sort_keys=True).encode())!=V6_STATIC:
   raise ValueError('The PEI Flight Sim update archive is incomplete.')
  files={}
  replacement=set(update.namelist())
  for k,digest in asset.items():
   if not k or k.startswith('/') or '..' in k.split('/') or chr(92) in k:
    raise ValueError('Unexpected asset name.')
   key='sim/'+k
   b=update.read(key) if key in replacement else stock.read(key)
   if sha(b)!=digest:
    raise ValueError('An original or updated asset failed verification: '+k)
   files[k]=b
 return files

def handler(files):
 class Static(BaseHTTPRequestHandler):
  protocol_version='HTTP/1.1'
  def log_message(self,*_):pass
  def do_GET(self):self.respond(True)
  def do_HEAD(self):self.respond(False)
  def respond(self,body):
   path=unquote(urlsplit(self.path).path).removeprefix('/') or 'index.html'
   data=files.get(path)
   if data is None:self.send_error(404);return
   n=len(data);a,b,status=0,n-1,200
   asked=self.headers.get('Range')
   if asked:
    m=re.fullmatch(r'bytes=(\d+)-(\d*)',asked)
    if m:
     a=int(m[1]);b=min(b,int(m[2]))if m[2]else b
    if not m or not 0<=a<=b<n:
     self.send_response(416);self.send_header('Content-Range',f'bytes */{n}');self.send_header('Content-Length','0');self.end_headers();return
    status=206
   self.send_response(status);self.send_header('Accept-Ranges','bytes')
   self.send_header('Content-Type',MIME.get(Path(path).suffix)or mimetypes.guess_type(path)[0]or'application/octet-stream')
   self.send_header('Content-Length',str(b-a+1))
   if status==206:self.send_header('Content-Range',f'bytes {a}-{b}/{n}')
   self.end_headers()
   if body:
    try:self.wfile.write(data[a:b+1])
    except (BrokenPipeError,ConnectionResetError):pass
 return Static

def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('original',nargs='?',type=Path,default=HERE/BASE_NAME)
 p.add_argument('--no-browser',action='store_true',help='Print the local address without opening it')
 p.add_argument('--original-building',action='store_true',help='Select only stock scenery')
 p.add_argument('--verify-only',action='store_true',help='Validate both ZIP files without opening a server')
 p.add_argument('--broadway',action='store_true',help='Open the previous Broadway detail pass')
 p.add_argument('--kensington',action='store_true',help='Open the four Kensington facades')
 a=p.parse_args()
 if a.broadway and (a.original_building or a.kensington):p.error('Choose one preview option.')
 try:files=site(a.original)
 except (OSError,ValueError,KeyError) as error:p.error(str(error))
 if a.verify_only:print(f'Verified {len(files)} exact simulator files.');return
 with ThreadingHTTPServer(('127.0.0.1',0),handler(files))as server:
  url=f'http://127.0.0.1:{server.server_port}/'+(BROADWAY if a.broadway else (KENSINGTON if a.kensington else URL_QUERY).format(0 if a.original_building else 1))
  print(url,flush=True)
  print('Keep this window open while flying. Ctrl+C stops the local server.',flush=True)
  if not a.no_browser:
   try:webbrowser.open(url)
   except webbrowser.Error:pass
  try:server.serve_forever()
  except KeyboardInterrupt:pass

if __name__=='__main__':
 main()
