from playwright.sync_api import sync_playwright
import subprocess,time,sys
subprocess.run("pkill -f t/[s]erver.mjs; sleep .5; rm -rf /tmp/wct-data",shell=True); subprocess.Popen(["node","t/server.mjs"],stdout=open("t/srv.log","w"),stderr=subprocess.STDOUT); time.sleep(1)
U="http://localhost:4173/"; errs=[]
def shot(p,n,full=True): p.wait_for_timeout(250); p.screenshot(path=f"t/{n}.png",full_page=full)
def over(p,n):
    w=p.evaluate("document.documentElement.scrollWidth-innerWidth"); 
    if w>0: print("OVERFLOW",n,w)
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True); p=c.new_page()
    p.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); p.on('pageerror',lambda e: errs.append(str(e)))
    p.goto(U); shot(p,'m0'); p.fill('[name=password]','wrong'); p.click('text=Continue'); p.wait_for_selector('.err:not(:empty)'); print(p.inner_text('.err')); p.fill('[name=password]','Test-Password9'); p.click('text=Continue'); p.wait_for_selector('.whos'); over(p,'who'); shot(p,'m1')
    p.click('[data-iam=alexandra]'); p.wait_for_selector('.hero')
    p.click('nav a[href="#kids"]'); p.wait_for_selector('.kid')
    for n in ['Luna','Olive','Wren','Kai']: p.click(f'.mk button[aria-label^="{n}"].here')
    p.click('.mk button[aria-label^="Indie"].absent'); p.wait_for_timeout(400); over(p,'kids'); shot(p,'m2')
    p.click('.info:has-text("Olive")'); shot(p,'m3',False); p.click('[data-close]')
    p.click('[data-addkid]'); p.fill('dialog [name=name]','River Newkid'); p.select_option('dialog [name=group]','6–9'); p.fill('dialog [name=parent]','Ana Newkid'); p.fill('dialog [name=phone]','+506 8888 1111'); p.check('dialog [value=more]'); shot(p,'m4',False); p.click('dialog .main'); p.wait_for_selector('.kid:has-text("River Newkid")')
    p.click('[data-kv=week]'); over(p,'kw'); shot(p,'m5'); p.click('[data-past]'); shot(p,'m6',False); p.click('dialog .row >> nth=0'); p.wait_for_timeout(400); print('past', p.inner_text('.wk strong')); p.click('text=This week'); p.wait_for_timeout(300)
    p.click('[data-kv=day]'); p.click('.days button >> nth=5'); p.wait_for_timeout(300); shot(p,'m7')
    p.click('nav a[href="#team"]'); over(p,'team'); p.click('[data-out]'); p.select_option('dialog [name=staff]','karen'); p.click('dialog .main'); p.wait_for_timeout(500); shot(p,'m8')
    p.click('nav a[href="#today"]'); p.wait_for_timeout(200); p.click('[data-addev] >> nth=0'); p.fill('dialog [name=title]','Winter solstice ceremony'); p.fill('dialog [name=from]','10:00'); shot(p,'m20',False); p.click('dialog .main'); p.wait_for_timeout(400); p.wait_for_timeout(200); over(p,'today'); p.goto(U+'#menu'); p.wait_for_timeout(200); over(p,'menu'); p.click('[data-take=snack] >> nth=0'); p.wait_for_timeout(400); p.evaluate("scrollTo(0,0)"); shot(p,'m17'); p.click('[data-duty=lunch] >> nth=1'); shot(p,'m18',False); p.click('[data-close]'); p.goto(U+'#today'); p.wait_for_timeout(200); shot(p,'m9')
    p.click('nav a[href="#week"]'); over(p,'week'); p.click('.plan .edit >> nth=1'); shot(p,'m10',False); p.click('[data-close]'); shot(p,'m11')
    p.click('nav a[href="#messages"]'); shot(p,'m12'); p.click('a[href="#messages/karen"]'); p.wait_for_timeout(400); p.fill('[name=text]','Hi Karen, can you bring the story basket tomorrow?'); p.click('text=Send'); p.wait_for_timeout(500); shot(p,'m13',False)
    p.goto(U+'#messages/all'); p.fill('[name=text]','Bring hats tomorrow, we are in the garden all morning.'); p.click('text=Post note'); p.wait_for_timeout(500); p.click('[data-pin]'); p.wait_for_timeout(300); shot(p,'m14')
    p.goto(U+'#team'); p.click('[data-share]'); p.wait_for_selector('#inv'); shot(p,'m15',False); p.click('[data-close]')
    p.click('[data-staff=karen]'); shot(p,'m19',False); p.click('[data-close]'); p.click('[data-lang=es]'); p.goto(U+'#today'); p.wait_for_timeout(300); over(p,'es'); shot(p,'m16'); p.click('[data-lang=en]')
    c2=b.new_context(viewport={'width':1360,'height':900},storage_state=c.storage_state()); q=c2.new_page(); q.on('pageerror',lambda e: errs.append(str(e)))
    for v in ['today','kids','week','menu','messages','team']: q.goto(U+'#'+v); q.wait_for_selector('h1'); q.wait_for_timeout(300); over(q,'d'+v); shot(q,'d-'+v)
    p.set_viewport_size({'width':340,'height':700}); 
    for v in ['today','kids','week','menu','team','messages']: p.goto(U+'#'+v); p.wait_for_timeout(200); over(p,'340'+v)
    print('errs',errs)
