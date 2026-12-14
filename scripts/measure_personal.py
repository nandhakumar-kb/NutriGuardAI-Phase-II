"""Local rendering probes, fictional profile only. Use after npm run build."""
import os,json,statistics
from playwright.sync_api import sync_playwright
url=os.getenv('BASE_URL','http://127.0.0.1:4190')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 results={}
 for width in (390,1366):
  p=b.new_page(viewport={'width':width,'height':900},service_workers='block')
  p.goto(url+'/personal')
  p.get_by_role('button',name='Try guest demo').click()
  p.get_by_label('Search foods').first.wait_for()
  p.wait_for_timeout(800)
  sample=p.evaluate("""async()=>{
    const frame=()=>new Promise(r=>requestAnimationFrame(r)), times=[], frames=[];
    const field=document.querySelector('input[type=search]') || document.querySelector('input[placeholder*="Idli"]')
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
    for(let k=0;k<25;k++){
      const start=performance.now()
      set.call(field,['idli','banana','இட்லி','dal',''][k%5])
      field.dispatchEvent(new Event('input',{bubbles:true}))
      const first=await frame(), second=await frame()
      times.push(performance.now()-start);frames.push(second-first)
    }
    return {times,frames}
  }""")
  assert p.get_by_label('Search foods').first.input_value()==''
  results[width]={}
  for k,a in sample.items():
   results[width][k]={'median_ms':round(statistics.median(a),2),'p95_ms':round(sorted(a)[23],2),'samples_ms':[round(x,2) for x in a]}
  p.close()
 print(json.dumps({'description':'Headless desktop Chromium on loopback, fresh context per width. 25 synthetic search inputs after initial render. times covers dispatch through two animation callbacks. frames covers the interval between these callbacks. Local timing only, not user latency or sustained FPS.','version':b.version,'runs':results},indent=2))
 b.close()
