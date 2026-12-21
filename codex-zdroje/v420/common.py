from playwright.sync_api import sync_playwright
import json,time,os
url='http://127.0.0.1:3420/test.html'
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=None if 'MODE' in os.environ else '/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-precise-memory-info','--no-proxy-server'])
def page(tag,ctx=None,init=''):
 p=(ctx or b.new_context(viewport={'width':800,'height':500})).new_page()
 def log(*a):
  with open('logs/'+tag+'.console','a') as f:print(*a,file=f)
 p.on('console',lambda m:log(m.type,m.text))
 p.on('pageerror',lambda e:log('PAGEERROR',e.message,e.stack))
 p.on('requestfailed',lambda r:log('FAIL',r.url,r.failure))
 p.add_init_script('window.raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.tick=f;'+init)
 if os.getenv('LEGACY'): p.add_init_script('Object.defineProperty(navigator,"locks",{value:undefined})')
 if os.getenv('REDUCED'):p.emulate_media(reduced_motion='reduce')
 p.goto(url)
 return p
