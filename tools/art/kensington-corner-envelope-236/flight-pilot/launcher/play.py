"""Launch the included simulator on this computer only (Python 3.9+)."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path, PurePosixPath
import re
from urllib.parse import unquote, urlsplit
import webbrowser

SITE=(Path(__file__).resolve().parent/'sim').resolve()
DEPARTURE='?departure=kensington-broadway-low&kensingtonEnvelope={}&sceneryObserver'
MIME={'.js':'text/javascript','.css':'text/css','.json':'application/json',
      '.glb':'model/gltf-binary','.gz':'application/gzip'}

class Static(BaseHTTPRequestHandler):
 def log_message(self,fmt,*args):
  pass
 def do_GET(self):
  return self.serve(True)
 def do_HEAD(self):
  return self.serve(False)
 def serve(self,body):
  raw=unquote(urlsplit(self.path).path)
  rel=PurePosixPath(raw.lstrip('/') or 'index.html')
  if rel.is_absolute() or '..' in rel.parts or '\\' in raw or '\x00' in raw:
   self.send_error(404);return
  try:
   local=(SITE/rel).resolve()
   if not local.is_relative_to(SITE) or not local.is_file():
    self.send_error(404);return
   length=local.stat().st_size
  except (OSError,ValueError):
   self.send_error(404);return
  lo,hi,status=0,length-1,200
  asked=self.headers.get('Range')
  if asked:
   match=re.fullmatch(r'bytes=(\d+)-(\d*)',asked)
   if match:
    lo=int(match[1])
    hi=min(hi,int(match[2]))if match[2] else hi
   if not match or not 0<=lo<=hi<length:
    self.send_response(416);self.send_header('Content-Range',f'bytes */{length}');self.end_headers();return
   status=206
  try:
   with local.open('rb') as data:
    self.send_response(status)
    self.send_header('Accept-Ranges','bytes')
    self.send_header('Content-Type',MIME.get(local.suffix)or mimetypes.guess_type(local.name)[0]or'application/octet-stream')
    self.send_header('Content-Length',str(hi-lo+1))
    if status==206:
     self.send_header('Content-Range',f'bytes {lo}-{hi}/{length}')
    self.end_headers()
    if not body:return
    data.seek(lo);left=hi-lo+1
    while left:
     chunk=data.read(min(left,65536))
     if not chunk:break
     self.wfile.write(chunk);left-=len(chunk)
  except (BrokenPipeError,ConnectionResetError):pass

def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--original',action='store_true',help='Same flight with the original building')
 p.add_argument('--no-browser',action='store_true',help='Print the local address without opening it')
 p.add_argument('--port',type=int,default=0,help='Port to bind (default: choose a free local port)')
 args=p.parse_args()
 if not (SITE/'index.html').is_file():
  p.error('Extract the entire ZIP before running play.py.')
 with ThreadingHTTPServer(('127.0.0.1',args.port),Static) as s:
  url=f'http://127.0.0.1:{s.server_port}/'+DEPARTURE.format(0 if args.original else 1)
  print(url,flush=True)
  print('Keep this window open while flying. Press Ctrl+C to close the simulator server.',flush=True)
  if not args.no_browser:
   try:webbrowser.open(url)
   except webbrowser.Error:pass
  try:s.serve_forever()
  except KeyboardInterrupt:pass

if __name__=='__main__':
 main()
