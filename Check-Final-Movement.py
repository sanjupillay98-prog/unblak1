"""Run isolated browser acceptance against the final movement update.
Uses disposable private DB on loopback; no customer data, hosting or real orders.
Chromium emulation does not establish physical phone acceptance.
"""
import os, sys, time, tempfile, subprocess, secrets
from pathlib import Path
import httpx
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
BASE='http://127.0.0.1:31579'
errors=[]
def pos(p):
 return p.evaluate('()=>window.__movementQA()')
def wait(p,cond,timeout=3500):
 end=time.monotonic()+timeout/1000
 while time.monotonic()<end:
  if cond(pos(p)):return
  p.wait_for_timeout(60)
 raise AssertionError('Movement condition not met '+str(pos(p)))
def enter(browser,code,width,height,touch):
 ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
 p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)[:200]))
 # Instrument only this browser test response, leaving shipped source unchanged.
 js=(ROOT/'Run/public/earth-museum/visit.js').read_text()
 needle='resize();mediaState();requestAnimationFrame(animate);'
 assert needle in js
 js=js.replace(needle,"window.__movementQA=()=>({x:cam.x,z:cam.z,yaw:cam.yaw,horizon,h,zoom:magnification,valid:plan.contains([cam.x,cam.z]),inside,modal:!!modal});"+needle)
 p.route('**/earth-museum/visit.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=js))
 p.goto(BASE+'/earth-museum/index.html')
 p.locator('input[name=code]').fill(code);p.locator('input[name=code]').press('Enter')
 p.wait_for_function('window.__movementQA && window.__movementQA().inside')
 p.wait_for_selector('.exhibit:not([hidden])')
 p.wait_for_timeout(400)
 assert p.locator('#steps').is_visible()
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
 return ctx,p
def screen(p,name):
 dest=os.getenv('QA_IMAGES')
 if dest: p.screenshot(path=str(Path(dest)/(name+'.jpg')),quality=86)
def desktop(browser,code):
 ctx,p=enter(browser,code,1440,900,False)
 origin=pos(p);screen(p,'museum-desktop')
 # Visible press-and-hold directional controls and keyboard.
 p.locator('[data-step=w]').click();wait(p,lambda s:s['z']>origin['z']+.25)
 z=pos(p)['z'];p.locator('[data-step=s]').click();wait(p,lambda s:s['z']<z-.25)
 p.keyboard.press('d');wait(p,lambda s:s['x']>origin['x']+.25)
 p.keyboard.press('a');wait(p,lambda s:abs(s['x']-origin['x'])<.16)
 p.click('#reset');p.wait_for_timeout(250)
 # Turn full circle with repeated drags, reverse and look up/down.
 for _ in range(4):
  p.mouse.move(1250,620);p.mouse.down();p.mouse.move(180,620,steps=10);p.mouse.up();p.wait_for_timeout(150)
 wait(p,lambda s:s['yaw']>6.28)
 p.click('#reset');p.wait_for_timeout(120)
 old=pos(p)['horizon']
 p.mouse.move(720,220);p.mouse.down();p.mouse.move(720,720,steps=8);p.mouse.up()
 wait(p,lambda s:s['horizon']>old+350);screen(p,'museum-look-up')
 p.mouse.move(720,720);p.mouse.down();p.mouse.move(720,130,steps=8);p.mouse.up()
 wait(p,lambda s:s['horizon']<old-40)
 p.click('#reset');p.wait_for_timeout(180)
 p.click('#zoomIn');wait(p,lambda s:s['zoom']>1.1)
 p.click('#lens');wait(p,lambda s:s['zoom']==1)
 p.click('#moveToggle');assert p.locator('#steps').is_hidden()
 p.click('#moveToggle');assert p.locator('#steps').is_visible()
 p.mouse.dblclick(720,735);wait(p,lambda s:s['z']>origin['z']+.4)
 assert not pos(p)['modal'] and pos(p)['valid']
 # Walk until the first partition and around the turn without through-wall motion.
 p.click('#reset');start=pos(p)
 p.keyboard.down('w')
 try:
  for _ in range(20):
   p.wait_for_timeout(200);assert pos(p)['valid']
 finally:p.keyboard.up('w')
 assert pos(p)['z']>start['z']+1
 screen(p,'museum-walk')
 ctx.close()
 print('PASS desktop buttons, keyboard, full turn, vertical look, zoom, hide/show, double-click, collision',flush=True)
def mobile(browser,code):
 ctx,p=enter(browser,code,390,844,True);screen(p,'museum-mobile')
 origin=pos(p)
 p.locator('[data-step=w]').tap();wait(p,lambda s:s['z']>origin['z']+.25)
 p.locator('[data-step=s]').tap();wait(p,lambda s:s['z']<origin['z']+.25)
 p.locator('[data-step=d]').tap();wait(p,lambda s:s['x']>origin['x']+.25)
 p.locator('[data-step=a]').tap();wait(p,lambda s:abs(s['x']-origin['x'])<.18)
 p.locator('#reset').tap();p.wait_for_timeout(160);origin=pos(p)
 p.touchscreen.tap(195,620);p.wait_for_timeout(45)
 assert abs(pos(p)['z']-origin['z'])<.02
 p.touchscreen.tap(195,620);wait(p,lambda s:s['z']>origin['z']+.3)
 assert not pos(p)['modal'] and pos(p)['valid']
 p.locator('#reset').tap();p.wait_for_timeout(160)
 c=ctx.new_cdp_session(p)
 def touch(kind,points):
  c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
 touch('touchStart',[(95,410),(280,410)])
 touch('touchMove',[(50,410),(330,410)])
 touch('touchEnd',[])
 wait(p,lambda s:s['zoom']>1.1);p.locator('#lens').tap();wait(p,lambda s:s['zoom']==1)
 touch('touchStart',[(100,280)]);touch('touchMove',[(310,460)]);touch('touchEnd',[])
 wait(p,lambda s:abs(s['yaw'])>.3)
 assert not pos(p)['modal']
 p.locator('#reset').tap();p.wait_for_timeout(200)
 p.locator('#moveToggle').tap();assert p.locator('#steps').is_hidden()
 p.locator('#moveToggle').tap();assert p.locator('#steps').is_visible()
 for width,height in [(320,740),(430,932),(844,390),(390,844)]:
  p.set_viewport_size({'width':width,'height':height});p.wait_for_timeout(180)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  for sel in ('#reset','#help','#zoomIn','[data-step=w]'):
   el=p.locator(sel);assert el.is_visible(),sel
   b=el.bounding_box();assert b and b['x']>=-1 and b['x']+b['width']<=width+1,(width,sel,b)
 ctx.close()
 print('PASS touch arrows, double tap, single tap no walking, pinch, look, reset, 320/390/430 and landscape',flush=True)
def main():
 with tempfile.TemporaryDirectory() as d:
  pwd=secrets.token_hex(24);proc=subprocess.Popen(['node','launch.mjs'],cwd=ROOT/'Run',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env={**os.environ,'PORT':'31579','LOCAL_ADMIN_PASSWORD':pwd,'UNBLAK_DB_PATH':str(Path(d)/'private.sqlite'),'UNBLAK_COLLECTION':'1','UNBLAK_DROP':'1','UNBLAK_INVITE':'1','UNBLAK_PRIVATE_DEMO':'1'})
  try:
   with httpx.Client(trust_env=False,headers={'origin':BASE}) as h:
    for i in range(100):
     try:
      if h.get(BASE+'/api/catalogue').is_success:break
     except httpx.HTTPError:pass
     time.sleep(.15)
    else:raise RuntimeError('Private preview startup failed')
    assert h.post(BASE+'/api/admin/login',data={'password':pwd}).status_code==303
    code=h.get(BASE+'/api/office/state').json()['invitation']
   with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    desktop(browser,code);mobile(browser,code);browser.close()
   assert not errors,errors
  finally:
   proc.terminate();proc.wait(timeout=20)
if __name__=='__main__':main()
