from pathlib import Path
from http.server import ThreadingHTTPServer
from serve import Handler
import sys
class Oversized(Handler):
 def serve(self,content):
  from urllib.parse import urlsplit
  if content and urlsplit(self.path).path.endswith('/art/canopy.webp') and self.headers.get('Sec-Fetch-Dest','')=='empty':
   self.send_response(200);self.send_header('Content-Type','image/webp');self.send_header('Cache-Control','no-store');self.send_header('Transfer-Encoding','chunked');self.end_headers()
   try:
    for n in (65536,65536,11717,32768):
     self.wfile.write((hex(n)[2:]+'\r\n').encode()+bytes(n)+b'\r\n');self.wfile.flush()
    self.wfile.write(b'0\r\n\r\n')
   except (BrokenPipeError,ConnectionResetError):pass
   print('controlled same-origin verification fetch: 200 chunked, no length, original IMG unchanged, 175557 total offered',flush=True)
  else:super().serve(content)
p=Path(__file__).resolve().parents[1];server=ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),Oversized);server.build=(p/'build').resolve();server.public=(p/'app/public').resolve();server.serve_forever()
