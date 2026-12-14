"""Run from the private checkout: python local/test_chain.py"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
import sqlite3
import unittest
import chain

DATE = '2026-12-15'
NEED = dict(crop='Tomato', grams=30, price=11, stock=0, yieldPct=90, kg=36.4)
PLAN = dict(date=DATE, meal='Lunch', menu='Tomato lunch', source='Fixture',
            forecast=1040, servings=1092, needs=[NEED], batch=300, buffer=5)
LOT = dict(crop='Tomato', farm='Example', location='Fixture', kg=125, ready='2026-12-14',
           expiry='2026-12-16', price=11, cost=5, freight=2)
REVIEW = dict(served=296, short=2, pan=1.2, plate=.6, redistributed=.25, compost=1)
VOTE = dict(date=DATE, meal='Lunch', attend=True, preference='Fruit')
PASSWORD = 'Local test fixture 61'


class Workspace(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.path = Path(cls.temp.name)/'rooms.sqlite'
        chain.initialize(cls.path)
        cls.tokens = {}
        for name in (*chain.ROLES,'second','visitor'):
            role = {'second':'farmer','visitor':'processor'}.get(name,name)
            form = dict(name=name,role=role,password=PASSWORD)
            if name != 'manager':
                chain.process('user', form, cls.tokens['manager'], cls.path)
            _, _, token = chain.process('setup' if name=='manager' else 'login', form, '', cls.path)
            cls.tokens[name] = token

    def setUp(self):
        self.room = self._testMethodName

    def call(self, endpoint, data, who):
        return chain.process(endpoint, data, self.tokens.get(who,''), self.path)

    def state(self, name='manager'):
        return self.call('state', dict(room=self.room), name)[1]

    def send(self, who, kind, data):
        version = len(self.state()['events'])
        self.call('event', dict(version=version, room=self.room, kind=kind, data=data), who)
        return self.state()['events'][-1]['id']

    def reject(self, *args):
        before = self.state()['events']
        with self.assertRaises(chain.Problem):
            self.send(*args)
        self.assertEqual(before, self.state()['events'])

    def supply(self, accepted):
        lot = self.send('farmer', 'lot', LOT)
        quote = self.send('farmer', 'quote', dict(lot=lot,buyer='hostel',kg=100,price=11))
        order = self.send('manager', 'order', dict(quote=quote,kg=90,extra=10))
        dispatch = self.send('driver','dispatch',dict(order=order,kg=100))
        receipt = self.send('store','receipt',dict(dispatch=dispatch,accepted=accepted,rejected=100-accepted))
        return receipt, order, lot

    def test_service(self):
        self.send('student','vote',VOTE)
        self.send('manager','plan',PLAN)
        self.reject('student','vote',VOTE)
        self.reject('cook','batch',dict(servings=1,lots=[]))
        receipt, order, _ = self.supply(100)
        self.reject('cook','batch',dict(servings=301,lots=[receipt]))
        self.send('cook','batch',dict(servings=300,lots=[receipt]))
        self.reject('cook','review',dict(REVIEW,served=301))
        self.reject('cook','review',dict(REVIEW,compost=2))
        self.send('cook','review',REVIEW)
        self.reject('farmer','lot',LOT)
        self.send('student','feedback',dict(rating=4,comment='Good'))
        self.send('manager','payment',dict(order=order,paid=1100))
        self.assertEqual(self.state('farmer')['events'],self.state('cook')['events'])
        self.assertEqual(self.state('cook')['events'][-1]['actor'],'manager')

    def test_partial_delivery(self):
        self.send('manager','plan',PLAN)
        receipt, order, lot = self.supply(25)
        self.reject('cook','batch',dict(servings=100,lots=[receipt]))
        self.reject('cook','batch',dict(servings=100,lots=[receipt]*2))
        self.reject('manager','payment',dict(order=order,paid=1100))
        self.reject('driver','dispatch',dict(order=order,kg=10))
        self.send('manager','payment',dict(order=order,paid=275))
        self.reject('manager','payment',dict(order=order,paid=10))
        q=self.send('processor','quote',dict(lot=lot,buyer='processor',kg=50,price=8))
        self.reject('farmer','order',dict(quote=q,kg=26,extra=0))
        o=self.send('farmer','order',dict(quote=q,kg=25,extra=0))
        d=self.send('driver','dispatch',dict(order=o,kg=25))
        data=dict(dispatch=d,accepted=25,rejected=0)
        self.reject('visitor','receipt',data)
        self.reject('store','receipt',data)
        self.reject('processor','receipt',dict(data,rejected=1))
        r=self.send('processor','receipt',data)
        self.reject('cook','batch',dict(servings=100,lots=[receipt,r]))
        self.send('processor','payment',dict(order=o,paid=200))
        # A separate quote can fill the 11.4 kg remaining gap without changing the firm order.
        backup = self.send('second', 'lot', LOT)
        bid = self.send('second', 'quote', dict(lot=backup,buyer='hostel',kg=25,price=10))
        self.reject('manager','order',dict(quote=bid,kg=0,extra=12))
        top = self.send('manager','order',dict(quote=bid,kg=0,extra=11.4))
        trip = self.send('driver','dispatch',dict(order=top,kg=11.4))
        delivery = self.send('store','receipt',dict(dispatch=trip,accepted=11.4,rejected=0))
        self.send('cook','batch',dict(servings=100,lots=[receipt,delivery]))

    def test_plan_inputs_stock(self):
        for invalid in [dict(NEED,kg=0),dict(NEED,yieldPct=0),dict(NEED,grams=-4),dict(NEED,price=None)]:
            self.reject('manager','plan',dict(PLAN,needs=[invalid]))
        self.send('manager','plan',dict(PLAN,needs=[dict(NEED,stock=50,kg=0)]))
        self.send('cook','batch',dict(servings=200,lots=[]))

    def test_ownership_and_dates(self):
        self.send('manager','plan',PLAN)
        self.reject('manager','plan',PLAN)
        self.reject('farmer','lot',dict(LOT,ready='2026-12-21'))
        lot=self.send('farmer','lot',dict(LOT,expiry='2026-12-14'))
        quote=dict(lot=lot,buyer='hostel',kg=100,price=10)
        self.reject('second','quote',quote)
        q=self.send('farmer','quote',quote)
        self.reject('manager','order',dict(quote=q,kg=95,extra=5))
        self.room+='2'
        self.reject('farmer','quote',quote)

    def test_session(self):
        self.assertFalse(self.state('nobody')['events'])
        self.assertFalse(self.state('student')['users'])
        self.assertTrue(self.state()['users'])
        form=dict(name='visitor',role='manager',password=PASSWORD)
        for method in ('setup','user'):
            with self.assertRaises(chain.Problem):
                self.call(method,form,'student')
        self.assertEqual(self.call('login',dict(form,password=PASSWORD+'x'),'')[0],401)
        _,_,token=self.call('login',form,'')
        state = chain.process('state', {}, token, self.path)[1]
        self.assertEqual(state['actor']['role'],'processor')
        chain.process('logout',{},token,self.path)
        self.assertIsNone(chain.process('state',{},token,self.path)[1]['actor'])
        self.reject('student','plan',PLAN)
        self.reject('nobody','vote',VOTE)

    def test_expiry(self):
        _,_,token=self.call('login',dict(name='second',password=PASSWORD),'')
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute('UPDATE sessions SET expires=0 WHERE digest=?',(chain.hashlib.sha256(token.encode()).digest(),))
        self.assertIsNone(chain.process('state',{},token,self.path)[1]['actor'])

    def test_concurrent_version_check(self):
        def write(name):
            try:
                return self.call('event',dict(room=self.room,version=0,kind='lot',data=LOT),name)[0]
            except chain.Problem as e:
                return e.status
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sorted(pool.map(write,['farmer','second'])),[200,409])
        self.assertEqual(len(self.state()['events']),1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
