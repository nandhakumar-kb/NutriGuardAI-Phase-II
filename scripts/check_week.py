from playwright.sync_api import sync_playwright
import json, os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [390,1366]:
  p=b.new_page(viewport={'width':width,'height':900},service_workers='block')
  p.set_default_timeout(8000)
  if width==1366:p.emulate_media(reduced_motion='reduce')
  p.on('pageerror',lambda e:print('ERROR',e))
  def go(route):
   p.goto('http://127.0.0.1:4188/'+route);p.wait_for_timeout(380)
  def click(s):p.get_by_text(s,exact=True).first.click()
  def snap(i):
   p.wait_for_timeout(360)
   if width==1366: assert p.locator('.chapter').evaluate('e=>getComputedStyle(e).animationName')=='none'
   assert p.evaluate('document.documentElement.scrollWidth')<=width
   assert p.locator('.week img').evaluate('x=>x.naturalWidth>0')
   p.screenshot(path=f'{width}-{i}.png')
  go('hostel');click('Compare weekly lunches →');snap(0)
  click('My local week');assert p.locator('.next').is_disabled();click('Sample week')
  p.locator('.sheet summary').filter(has_text='Carrot').first.click()
  price=p.get_by_label('₹ / bought kg').last
  price.fill('60.84')
  click('Compare lunches →')
  assert 'Extra per week' in p.locator('.stats').inner_text()
  cap=p.get_by_role('checkbox',name='Never raise the cost',exact=False)
  cap.check()
  assert 'Same cost' in p.locator('.stats').inner_text()
  p.reload();assert cap.is_checked()
  cap.uncheck()
  click('← Back')
  p.locator('.sheet summary').filter(has_text='Carrot').first.click()
  price.fill('36')
  click('Compare lunches →');snap(1)
  print(width,p.locator('table').inner_text())
  click('Lock and check supply →');snap(2)
  rec=p.get_by_label('Received kg').first
  rec.fill('0');assert p.locator('.next').is_disabled();rec.fill('53')
  p.reload();p.locator('.next').wait_for();click('Open batch sheets →');snap(3)
  serv=p.get_by_label('Served',exact=True).first
  serv.fill('101');assert p.locator('.next').is_disabled();serv.fill('95')
  click('Review the week →');snap(4)
  with p.expect_download() as d:click('Save week as JSON')
  data=json.load(open(d.value.path()));print(data['results']);assert data['results']['served']==665
  assert data['results']['leftovers']==7 and abs(data['results']['returns']-6.3)<1e-7
  for path in ['products','produce','weekly-shop','label-compare','food-log','farm','hostel']:
   go(path);p.wait_for_function("document.querySelector('main')?.innerText.length>40");print(path,p.locator('main').first.inner_text()[:75]);assert len(p.locator('main').first.inner_text())>40
  click('Start another lunch');click('Archive and start new lunch')
  p.get_by_label('Lunch date').fill('2026-12-22')
  click('Save forecast')
  p.reload();p.get_by_text('Saved lunch date',exact=True).wait_for()
  for route in ['menu','purchase','kitchen','review']:
   go('hostel/'+route);p.wait_for_timeout(600);assert 'Page not found' not in p.locator('main').inner_text()
  assert '22 Dec 2026' in p.locator('main').inner_text()
  go('hostel/week');click('My local week')
  def fill(label,v,i=0):
   p.get_by_label(label,exact=True).nth(i).fill(str(v))
  fill('Source / references','Test fixtures');fill('Input date','2026-12-12');fill('First Monday','2026-12-14')
  for k,v in zip(['Diners / lunch','Plates / batch','Max batches / day','Target ₹ / plate','Protein goal g','Fibre goal g'],[10,6,2,5,2,2]):fill(k,v)
  for day in 'Mon Tue Wed Thu Fri Sat Sun'.split():
   fill(day,'Test bowl');fill(day+' g',100);fill(day+' g',0,1)
  for i in range(2):
   p.get_by_label('Swap group').nth(i).select_option('Vegetable')
   for k,v in zip(['Name','₹ / bought kg','Edible yield %','Stock kg','kcal / 100 g','Protein g / 100 g','Fibre g / 100 g'],[['Beans','Carrot'][i],60-i*20,100,1,40,2,3]):fill(k,v,i)
  click('Compare lunches →');assert '-140' in p.locator('table').inner_text()
  click('Lock and check supply →');fill('Log source','Fixture');fill('Log date','2026-12-20')
  for i in range(2):
   fill('Booked kg',0,i);fill('Received kg',0,i)
  fill('Optional quote kg',6,1);assert p.locator('.next').is_disabled()
  fill('Farm / booking ref','A',1);fill('Booked kg',6,1);assert p.locator('.next').is_disabled()
  fill('Received kg',6,1);click('Open batch sheets →')
  for i in range(7):
   for k,v in zip(['Cooked','Served','Short','Left kg','Plate kg'],[10,10,1,0,.1]):fill(k,v,i)
  click('Review the week →');assert '70 served · 7 short' in p.locator('.week').inner_text()
  p.reload();p.get_by_text('Save week as JSON').wait_for()
  p.route('https://nutriguardai.vercel.app/scan',lambda route:route.fulfill(body='Scanner handoff'))
  go('scan');p.wait_for_url('https://nutriguardai.vercel.app/scan')
  print(width,'local entry, forecast and scanner redirect passed')
 b.close()
