"""Optional local desktop and touch smoke test. Uses Playwright, Chromium, httpx.
Starts only a disposable private copy on loopback 3030. Run from package root.
Set CHROMIUM_BIN if using a system browser. No data files or passwords are retained."""
import os,sys,tempfile,subprocess,shutil,secrets,time,re
from pathlib import Path
import httpx
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parent).resolve()
base='http://127.0.0.1:3030'
hall='/earth-museum/index.html'
errors=[]
mode=sys.argv[2] if len(sys.argv)>2 else 'all'
def screen(p,name):
 if os.getenv('QA_IMAGES'):
  p.screenshot(path=str(Path(os.environ['QA_IMAGES'])/(name+'.jpg')),quality=84)
def page(browser,width=1440,height=900,touch=False):
 ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
 p=ctx.new_page()
 p.on('pageerror',lambda e: errors.append(str(e)[:180]))
 p.on('dialog',lambda d:d.accept())
 p.set_default_timeout(18000)
 return p
def ready(p):
 p.wait_for_selector('.officeTimer');p.wait_for_timeout(100)
 assert p.locator('#void').is_visible() and p.locator('#drop .officeCards').count()==0
 assert p.locator('.officeTimer').text_content()
def store(browser,pwd):
 p=page(browser)
 p.goto(base);ready(p)
 p.locator('.earth-can').click()
 p.locator('.earth-sizes button[aria-label="M"]').click()
 p.locator('.earth-reveal').click()
 p.locator('.six-bag-total button').click()
 p.locator('button[form="six-delivery-form"]').click()
 p.wait_for_selector('#checkout-name-error')
 for k,v in dict(name='Preview Buyer',email='preview@example.invalid',phone='9000000000',address='10 Fictional Test Address',city='Pune',state='Maharashtra',pincode='411001').items():
  p.locator('#checkout-'+k).fill(v)
 p.locator('button[form="six-delivery-form"]').click()
 p.get_by_text('Place Order',exact=True).click()
 p.wait_for_selector('.six-confirm')
 print('PASS browser VOID, hidden cards, countdown, size, invalid form and private checkout',flush=True)
 p.goto(base+'/admin');p.locator('input[name=password]').fill(pwd);p.locator('[name=password]').press('Enter')
 p.wait_for_selector('.launchPanel')
 screen(p,'owner')
 p.locator('nav a[href="#orders"]').click()
 p.locator('[name=orderQuery]').fill('VOID M')
 p.wait_for_timeout(650)
 p.locator('[data-act=orderDetail]').click()
 p.wait_for_selector('#editor[open]')
 assert '10 Fictional Test Address' in p.locator('#fields').inner_text()
 p.select_option('[name=newStatus]','Packed');p.click('[data-act=orderUpdate]')
 p.wait_for_selector('.changeNote');assert 'Saved' in p.locator('.changeNote').inner_text(),p.locator('.changeNote').inner_text()
 p.click('[data-act=orderClose]');assert p.input_value('[name=orderQuery]')=='VOID M'
 assert 'Packed' in p.locator('#orderResults').inner_text()
 screen(p,'orders')
 p.click('nav a[href="#inventory"]');p.select_option('[name=stockLevel]','low')
 p.wait_for_timeout(100)
 assert p.locator('[data-stock-id="can"]').is_hidden()
 assert p.locator('[data-stock-id="signature-tee"]').is_visible()
 p.click('[data-act=stockClear]')
 assert p.input_value('[name=stockcan1]')=='9'
 p.fill('[name=stockcan1]','-1');p.click('[data-act=saveStock][data-val=can]')
 p.wait_for_selector('.dangerBox')
 p.fill('[name=stockcan1]','9');p.fill('[name=limitcan1]','9');p.click('[data-act=saveStock][data-val=can]')
 p.wait_for_selector('[name=limitcan1][value="9"]')
 print('PASS browser order search, detail, status and inventory filters, invalid edit and threshold',flush=True)
 p.click('nav a[href="#website"]')
 p.fill('[name=aboutHeading]','Private studio test')
 p.click('[data-act=preview]');f=p.frame_locator('#preview');f.locator('.officeTimer').wait_for()
 assert f.locator('#ub81-origin').inner_text().upper()=='PRIVATE STUDIO TEST'
 assert httpx.get(base+'/api/experience',trust_env=False).json()['aboutHeading']!='Private studio test'
 p.click('#close');p.click('[data-act=publish]')
 p.wait_for_selector('#notice:has-text("Published to your private store")')
 assert httpx.get(base+'/api/experience',trust_env=False).json()['aboutHeading']=='Private studio test'
 p.set_viewport_size(dict(width=390,height=844))
 for area in ['orders','inventory','museum','website','marketing','settings']:
  p.click('#menu');p.click('nav a[href="#'+area+'"]');p.wait_for_selector('#screen .card')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),area
  if area=='orders':screen(p,'orders-phone')
 p.click('header form button')
 p.wait_for_selector('input[name=password]')
 assert p.request.get(base+'/api/office/state').status==403
 print('PASS private draft, iframe preview, publish, owner mobile widths, logout denial',flush=True)
 p.context.close()
def enter(p,code):
 p.goto(base+hall)
 p.fill('input[name=code]',code);p.press('input[name=code]','Enter')
 p.wait_for_selector('#view')
 p.wait_for_selector('.exhibit:not([hidden])')
 p.wait_for_timeout(400)
def substantial(p):
 return p.evaluate("""()=>{const c=document.querySelector('#view'),g=c.getContext('2d'),v=g.getImageData(0,0,c.width,c.height).data;
 let total=0,lit=0,dim=0;for(let i=0;i<v.length;i+=4*173){let a=v[i]+v[i+1]+v[i+2];total++;if(a>155)lit++;if(a<75)dim++}return lit/total>.02&&dim/total>.01}""")
def check(p,fn,arg=None):
 for i in range(80):
  if p.evaluate(fn,arg):return
  p.wait_for_timeout(100)
 raise AssertionError((arg,p.locator('#tourStop').text_content(),p.url))
def tour(browser,code,names,width):
 touch=width<700
 p=page(browser,width,844 if touch else 900,touch)
 enter(p,code);assert substantial(p);screen(p,'entrance-'+str(width))
 p.click('#directory')
 assert p.locator('#roomMap button[disabled]').count()==7
 p.click('#tourAgain')
 for rev in [False,True]:
  for i in (reversed(range(13)) if rev else range(13)):
   title=names[i]
   check(p,"([title,rev])=>{const s=document.querySelector('#tourStop').textContent;return s.includes(title)&&s.includes('Return')===rev}",arg=[title,rev])
   check(p,"""name=>{const b=document.querySelector('[aria-label="View '+name+'"]');if(!b||b.hidden)return false;
    const r=b.getBoundingClientRect();return Math.abs(r.x+r.width/2-innerWidth/2)<6}""",arg=title)
   p.wait_for_timeout(110)
   assert substantial(p),(width,rev,title)
   if i==2 or i==12:screen(p,'tour-'+str(width)+'-'+str(i)+'-'+str(rev))
   if touch:p.touchscreen.tap(width/2,365)
   else:p.mouse.click(width/2,400)
   p.wait_for_selector('#detail[open]')
   assert title==p.text_content('#piece'),(title,p.text_content('#piece'))
   assert p.locator('#collect').is_hidden() and p.locator('#amount').is_hidden()
   check(p,"()=>document.querySelector('#photo').complete&&document.querySelector('#photo').naturalWidth>0")
   if i==2 and not rev:
    p.click('#enlarge');p.wait_for_selector('#loupe[open]');p.click('#in');assert p.text_content('#scaleText')=='150%'
    p.go_back();p.wait_for_selector('#loupe',state='hidden');assert p.locator('#detail').is_visible()
   p.click('#detail .close');p.wait_for_selector('#detail',state='hidden')
   p.click('#tourNext')
  print('PASS',width,'return' if rev else 'forward','walk, 13 focused pieces, matching galleries and rendered frames',flush=True)
 p.wait_for_selector('#tourRail',state='hidden')
 p.click('#reset')
 p.click('#leave');p.wait_for_url('**/#museum')
 p.context.close()
def run(browser,folder):
 global proc
 cwd=root/'Run'
 launch=(root/'Start-Private.cmd').read_text()
 assert 'node launch.mjs' in launch and '%~dp0Run' in launch
 flags=dict(re.findall(r'set "(UNBLAK_INVITE|UNBLAK_DROP|UNBLAK_PRIVATE_DEMO|PORT)=(\d+)"',launch))
 assert flags=={'UNBLAK_INVITE':'1','UNBLAK_DROP':'1','UNBLAK_PRIVATE_DEMO':'1','PORT':'3030'}
 pwd=secrets.token_hex(22)
 proc=subprocess.Popen(['node','launch.mjs'],cwd=cwd,stdout=subprocess.DEVNULL,env={**os.environ,**flags,'LOCAL_ADMIN_PASSWORD':pwd,'UNBLAK_DB_PATH':str(folder/'atelier-demo.sqlite')})
 try:
  with httpx.Client(trust_env=False,headers={'origin':base}) as c:
   for _ in range(120):
    assert proc.poll() is None
    try:
     if c.get(base+'/api/catalogue').is_success: break
    except httpx.HTTPError:pass
    time.sleep(.15)
   assert c.get(base+'/api/office/state').status_code==403
   assert c.post(base+'/api/admin/login',data={'password':pwd}).status_code==303
   code=c.get(base+'/api/office/state').json()['invitation']
   room=c.get(base+'/api/museum/layout').json()
   names=[next(p['name'] for p in room['products'] if p['id']==s['productId']) for s in room['slots'] if s['active']]
   assert len(names)==13 and names[2]=='SOFT LANDING'
  if mode in ('all','store'):store(browser,pwd)
  if mode in ('all','desktop'):tour(browser,code,names,1440)
  if mode in ('all','mobile'):tour(browser,code,names,390)
  if mode in ('all','controls'):inputs(browser,code)
  assert not errors,errors
 finally:
  proc.terminate();proc.wait(timeout=15)
  if errors:print('Browser errors',errors[:3],flush=True)
def inputs(browser,code):
 def rect(p):
  b=p.locator('.exhibit').first.bounding_box()
  return [round(b[k],1) for k in ('x','y','width','height')] if b else None
 p=page(browser);enter(p,code)
 orig=rect(p)
 p.mouse.move(720,745);p.mouse.wheel(0,110);p.wait_for_timeout(220)
 assert rect(p)!=orig
 p.click('#reset');p.wait_for_timeout(170)
 p.mouse.dblclick(720,735);p.wait_for_timeout(300)
 assert rect(p)!=orig and not p.locator('#detail').is_visible()
 p.click('#reset');p.wait_for_timeout(220)
 p.keyboard.press('w');p.wait_for_timeout(180)
 assert rect(p)!=orig
 p.click('#reset');p.wait_for_timeout(180)
 x,y,w,h=rect(p);p.mouse.move(x+w/2,y+h*.35);p.mouse.wheel(0,-180)
 p.wait_for_selector('#lens');assert '100%' not in p.text_content('#lens')
 p.click('#lens');p.wait_for_timeout(200)
 assert rect(p)==orig
 p.mouse.move(860,630);p.mouse.down();p.mouse.move(40,300,steps=5);p.mouse.up();p.wait_for_timeout(200)
 assert substantial(p) and not p.locator('#detail').is_visible()
 p.click('#reset');p.wait_for_timeout(160)
 p.keyboard.press('i');p.wait_for_selector('#index[open]');p.keyboard.press('Escape');p.wait_for_selector('#index',state='hidden')
 print('PASS desktop scroll, floor double click, W, wheel zoom, drag, reset, keyboard index',flush=True)
 p.context.close()
 p=page(browser,390,844,True);enter(p,code)
 d=p.context.new_cdp_session(p)
 def touches(kind,points):
  d.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
 def pinch():
  touches('touchStart',[(130,420),(260,420)])
  touches('touchMove',[(75,420),(315,420)])
  touches('touchEnd',[])
  p.wait_for_timeout(140)
 origin=rect(p)
 for i in range(10):
  p.touchscreen.tap(195,630)
  assert rect(p)==origin,('single floor tap',i)
  p.touchscreen.tap(195,630)
  for _ in range(15):
   p.wait_for_timeout(55)
   if rect(p)!=origin:break
  assert rect(p)!=origin and not p.locator('#detail').is_visible(),('double floor tap',i)
  p.locator('#reset').tap();p.wait_for_timeout(200)
  for _ in range(15):
   if rect(p)==origin:break
   p.wait_for_timeout(80)
 pinch()
 assert p.locator('#lens').is_visible()
 p.locator('#lens').tap();p.wait_for_timeout(180)
 assert rect(p)==origin
 touches('touchStart',[(195,630)]);touches('touchCancel',[])
 p.touchscreen.tap(195,630);p.wait_for_timeout(150);assert rect(p)==origin
 touches('touchStart',[(95,460)]);touches('touchMove',[(280,270)]);touches('touchEnd',[]);p.wait_for_timeout(160)
 assert rect(p)!=origin and not p.locator('#detail').is_visible() and substantial(p)
 p.locator('#reset').tap();p.wait_for_timeout(200)
 p.locator('.exhibit').first.wait_for(state='visible')
 x,y,w,h=rect(p)
 p.touchscreen.tap(x+w/2,y+h*.3);p.wait_for_selector('#detail[open]')
 assert p.locator('#loupe').is_hidden()
 b=p.locator('#enlarge').bounding_box();y=b['y']+b['height']*.50
 touches('touchStart',[(130,y),(260,y)]);touches('touchMove',[(70,y),(320,y)]);touches('touchEnd',[])
 p.wait_for_selector('#loupe[open]');p.wait_for_timeout(150)
 assert int(p.text_content('#scaleText').rstrip('%'))>100 and p.locator('#lens').is_hidden()
 p.locator('#loupe .close').tap();p.wait_for_timeout(140)
 p.locator('#detail .close').tap();p.wait_for_timeout(180)
 assert rect(p)==origin
 for w,h in [(360,800),(430,932),(844,390),(390,844)]:
  p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(320)
  assert substantial(p) and p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert p.locator('#directory').is_visible() and p.locator('#reset').is_visible()
 print('PASS 10 touch double taps, single floor rejection, room and photograph pinches, cancel, drag, phone widths and landscape',flush=True)
 p.context.close()
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as temp,sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or None,headless=True,args=['--disable-gpu','--disable-dev-shm-usage'])
  print('Chromium',browser.version,flush=True)
  run(browser,Path(temp));browser.close()
