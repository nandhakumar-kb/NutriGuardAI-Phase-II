import unittest,tempfile,sys,json,sqlite3
from pathlib import Path
import server

class Catalogue(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db=Path(tmp.name)/'test.sqlite'
        server.seed(data,self.db)
    def test_roundtrip(self):
        self.assertEqual(server.catalogue('/api/foods',self.db)[1]['foods'],sorted(data,key=lambda x:x['name']))
        with sqlite3.connect(self.db) as conn:
            self.assertEqual(conn.execute('select count(*) from nutrients').fetchone()[0],len(data)*13)
            self.assertTrue(conn.execute('select count(*) from nutrients where amount is null').fetchone()[0])
    def test_filter(self):
        self.assertEqual(server.catalogue('/api/foods?id=apple',self.db)[1]['foods'],[f for f in data if f['id']=='apple'])
        self.assertEqual(server.catalogue('/api/foods?id=unknown',self.db)[1]['foods'],[])
    def test_validation(self):
        for p in ['?condition=test','?id=x&id=y','?id=']:
            self.assertEqual(server.catalogue('/api/foods'+p,self.db)[0],400)
        self.assertEqual(server.catalogue('/api/profile',self.db)[0],404)
    def test_rollback(self):
        for key,v in [('kcal',-1),('source',''),('serving',0)]:
            with self.assertRaises(ValueError):
                server.seed([dict(data[0],**{key:v})],self.db)
            self.assertEqual(len(server.catalogue('/api/foods',self.db)[1]['foods']),len(data))
if __name__=='__main__':
    data=json.load(sys.stdin)
    unittest.main()
