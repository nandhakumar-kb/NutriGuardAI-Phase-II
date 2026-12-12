"""Optional loopback catalogue and static preview. No profile or chat routes."""
import json, sqlite3, sys, math, os
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import mimetypes

HERE = Path(__file__).resolve().parent
DB = HERE/'foods.sqlite'
DIST = HERE.parent/'dist'
KEYS = 'kcal protein carbs fibre sugar addedSugar fat saturatedFat sodium potassium calcium iron vitaminC'.split()

def seed(records, path=DB):
    if not records:
        raise ValueError('No catalogue')
    with sqlite3.connect(path) as db:
        db.executescript((HERE/'001.sql').read_text())
        db.execute("INSERT OR REPLACE INTO release VALUES('personal',4)")
        db.execute('DELETE FROM foods')
        for row in records:
            if not row['source'] or not row['date'] or not row['id'] or row['serving']<=0:
                raise ValueError('Missing source, date, id or serving')
            db.execute('INSERT INTO foods VALUES(?,?,?,?)',
                       (row['id'], row['category'], row['name'], json.dumps(row,allow_nan=False)))
            for key in KEYS:
                v=row[key]
                if v is not None and (type(v) not in (int,float) or not math.isfinite(v) or v<0):
                    raise ValueError(key)
                db.execute('INSERT INTO nutrients VALUES(?,?,?)',(row['id'],key,v))
            db.executemany('INSERT INTO exclusions VALUES(?,?)',[(row['id'],a) for a in row['allergens']])

def catalogue(route, path=DB):
    url=urlsplit(route)
    if url.path!='/api/foods':
        return 404, {'error':'Unknown endpoint'}
    q=parse_qs(url.query,keep_blank_values=True)
    if set(q)-{'id','category'} or any(len(v)!=1 or not 0<len(v[0])<=80 for v in q.values()):
        return 400, {'error':'Use one id or category value per field'}
    with sqlite3.connect(path.as_uri()+'?mode=ro',uri=True) as db:
        rows=db.execute('SELECT data FROM foods WHERE 1=1'+''.join(' AND '+k+'=?' for k in q)+' ORDER BY name',[v[0] for v in q.values()])
        return 200, {'version':4, 'foods':[json.loads(row[0]) for row in rows]}

class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_GET(self):
        route=urlsplit(self.path).path
        if route.startswith('/api/'):
            try:
                code, body=catalogue(self.path)
            except sqlite3.Error:
                code, body=503, {'error':'Initialize the catalogue first'}
            data=json.dumps(body).encode()
            mime='application/json'
        else:
            file=(DIST/route.lstrip('/')).resolve()
            if DIST not in file.parents and file!=DIST:
                return self.send_error(404)
            if not file.suffix:
                file=DIST/'index.html'
            if not file.is_file():
                return self.send_error(404)
            code,data,mime=200,file.read_bytes(),mimetypes.guess_type(file)[0] or 'application/octet-stream'
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.end_headers()
        self.wfile.write(data)

if __name__=='__main__':
    if sys.argv[1:]==['seed']:
        seed(json.load(sys.stdin))
    else:
        ThreadingHTTPServer((os.getenv('PREVIEW_BIND','127.0.0.1'),4190),Preview).serve_forever()
