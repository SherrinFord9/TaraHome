import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const host = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(host.hostname) || host.origin==='https://tarahome.ai',
  'Use a loopback preview or the canonical site');
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  for (const width of [320,390,768,1024,1440]) {
    const page = await browser.newPage({viewport:{width,height:width<800?844:900},
      reducedMotion:width===320?'reduce':'no-preference',serviceWorkers:'block'});
    page.setDefaultTimeout(5000);
    const errors=[];
    let videoRequests = 0;
    page.on('request',r=>{if (r.url().endsWith('.mp4')) videoRequests++});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push([r.url(),r.status()])});
    await page.route('**/*',route=>{
      const req=route.request();
      if(req.method()==='GET' && new URL(req.url()).origin===host.origin) return route.continue();
      return route.abort();
    });
    await page.goto(host.href);
    const click=selector=>page.locator(selector).first().click();
    if(width<970){
      await click('.th-open');
      await page.locator('.th-head nav').waitFor({state:'visible'});
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.th-open').getAttribute('aria-expanded'),'false');
    }
    const compact=width<=730;
    if(!compact) for(const name of ['Good night','Morning','Coming home']){
      await page.locator('.scene-picks').getByRole('button',{name,exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('.home-photo').naturalWidth>0);
    }
    const originalUrl = page.url();
    assert.equal(videoRequests,0);
    if(compact){
      assert(!await page.locator('.watch-sketch').isVisible());
      assert(!await page.locator('.home-intro .home-cta').isVisible());
      await click('.watch-link');
    }else{
      const sketch=await page.locator('.watch-sketch').boundingBox();
      const bar=await page.locator('.scene-bar').boundingBox();
      assert(sketch.x>=0 && sketch.x+sketch.width<=width && sketch.y+sketch.height<bar.y);
      const alignment=await page.locator('.watch-link').evaluate(el=>{
        const icon=el.querySelector('.watch-icon').getBoundingClientRect();
        const arrow=[...el.querySelectorAll('.watch-sketch>path')].find(path=>path.getBoundingClientRect().width);
        // The tip is the uppermost vertex, not the end of the arrowhead stroke.
        const tip=Array.from({length:201},(_,i)=>arrow.getPointAtLength(arrow.getTotalLength()*i/200))
          .reduce((top,p)=>p.y<top.y?p:top).matrixTransform(arrow.getScreenCTM());
        return [tip.x-icon.left-icon.width/2,tip.y-icon.bottom];
      });
      assert(Math.abs(alignment[0])<1 && alignment[1]>0 && alignment[1]<7,JSON.stringify(alignment));
      await click('.watch-sketch');
    }
    const movie = page.locator('.home-film video');
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.1);
    assert.equal(page.url(),originalUrl);
    assert.equal(await page.evaluate(()=>window.scrollY),0);
    assert(await movie.evaluate(v=>v.playsInline && v.videoWidth>0 && v.controls));
    const seekCaption = async (at,text)=>{
      await movie.evaluate((v,t)=>{v.pause();v.currentTime=t},at);
      await page.waitForFunction(expected=>{
        const v = document.querySelector('video');
        return !v.seeking && v.textTracks[0]?.activeCues?.[0]?.text.includes(expected);
      },text);
    };
    assert.equal(await movie.evaluate(v=>v.videoWidth),1920);
    await movie.evaluate(v=>{v.textTracks[0].mode='showing'});
    const lightLevels=()=>movie.evaluate(v=>{
      const canvas=document.createElement('canvas');
      canvas.width=192;canvas.height=108;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(v,0,0,192,108);
      const red=(x,y)=>ctx.getImageData(x,y,32,28).data.filter((_,i)=>i%4===0)
        .reduce((sum,val)=>sum+val,0)/(32*28);
      return {lamp:red(20,34),table:red(100,76)};
    });
    await seekCaption(6.48,'turn out the lights');
    const on=await lightLevels();
    await seekCaption(6.51,'Light switch clicks');
    const off=await lightLevels();
    assert(on.lamp-off.lamp>80 && off.table>10 && Math.abs(on.table-off.table)<5,JSON.stringify({on,off}));
    assert.equal(await movie.evaluate(v=>v.duration),93.5);
    await seekCaption(11,'turns your habits into automations');
    await seekCaption(13.5,'approve each one');
    await seekCaption(17,'before making any updates');
    await seekCaption(22,'11:30 on Fridays');
    await seekCaption(25,'rewire my home');
    await seekCaption(37,'Tara Life');
    await seekCaption(40,'One song, multiple rooms.');
    await seekCaption(44,'What else can I connect?');
    await seekCaption(46,'lawn mower');
    await seekCaption(49,'battery charge');
    await seekCaption(52,'front camera');
    await seekCaption(55,'dim the lights');
    await seekCaption(56.5,'humidity');
    await seekCaption(58,'doors and windows');
    await seekCaption(59.3,'and so much more.');
    await seekCaption(61,'ProCare');
    await seekCaption(64,'privacy');
    await seekCaption(67,'your own home server');
    await seekCaption(72,'robot vacuum');
    await seekCaption(76,'next ten years');
    await seekCaption(80,'robot helping out');
    await click('.swap-film');
    await page.waitForFunction(()=>document.querySelector('video').duration<34);
    await seekCaption(25,'It found the bedroom lights');
    await click('.swap-film');
    await page.waitForFunction(()=>document.querySelector('video').duration>85);
    await seekCaption(84,'guest visit on your calendar');
    await seekCaption(86,'With your approval');
    await seekCaption(88,'deliver fresh towels');
    await seekCaption(92,'Room to grow');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('video').hasAttribute('src'));
    assert(await movie.evaluate(v=>v.paused));
    assert(await page.locator('.watch-link').evaluate(btn=>btn===document.activeElement));
    await click('.watch-link');
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.1);
    assert(await movie.evaluate(v=>v.currentTime<5));
    await click('[aria-label="Close video"]');
    await page.waitForFunction(()=>!document.querySelector('dialog').open);
    if(width===320) assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    const walk=page.locator('.walk-track');
    const stops=walk.locator('.walk-stops button');
    const manual=compact;
    assert.equal(await stops.count(),6);
    assert.equal(await walk.locator('.walk-play').isVisible(),!manual);
    if(!manual) await click('.walk-play');
    assert.equal(await walk.evaluate(el=>el.offsetHeight===el.firstElementChild.offsetHeight),manual);
    if(!manual){
      // Real users can release the wheel on either side of a transition.
      for(const position of [.48,1.52,2.52,3.48,4.55]){
        await walk.evaluate((el,i)=>{
          const stage=el.firstElementChild;
          window.scrollTo(0,el.offsetTop-parseFloat(getComputedStyle(stage).top)+(el.offsetHeight-stage.offsetHeight)*i/5);
        },position);
        await page.waitForFunction(i=>document.querySelector('.walk-stage').dataset.stop===String(Math.round(i)),position);
        await page.waitForTimeout(320);
        const state=await walk.evaluate(el=>{
          const caption=el.querySelector('[data-caption][aria-hidden=false]');
          const visible=selector=>[...el.querySelectorAll(selector)].filter(n=>getComputedStyle(n).visibility==='visible');
          const gap=visible('.walk-phone,.walk-tablet').map(n=>caption.getBoundingClientRect().top - n.getBoundingClientRect().bottom);
          return {photos:visible('.walk-image').length,opacity:getComputedStyle(caption).opacity,gap};
        });
        assert.equal(state.photos,1);
        assert.equal(state.opacity,'1');
        if(width<=730) assert(state.gap.every(g=>g>=0),JSON.stringify({width,position,state}));
      }
    }
    for(const index of [1,2,3,4,5,0]){
      if(compact){
        for(let n=0;n<(index===0?5:1);n++)await click(index===0?'.walk-pager button:first-child':'.walk-pager button:last-child');
      }else if(index===3||index===0) await stops.nth(index).click();
      else await walk.evaluate((el,i)=>{
        const stage=el.firstElementChild;
        window.scrollTo(0,el.offsetTop-parseFloat(getComputedStyle(stage).top)+(el.offsetHeight-stage.offsetHeight)*i/5);
      },index);
      await page.waitForFunction(i=>{
        const stage=document.querySelector('.walk-stage');
        const caption=stage.querySelectorAll('[data-caption]')[i];
        return stage.dataset.stop===String(i)&&Number(getComputedStyle(caption).opacity)>.97;
      },index);
      assert.equal(await stops.nth(index).getAttribute('aria-current'),'step');
      assert.equal(await walk.locator('[data-caption]:visible').count(),1);
      if(manual) assert.equal(await page.evaluate(()=>window.scrollY),0);
      const layer=['approach','porch','room','walk-tablet','sound','brain'][index];
      await walk.locator('.'+layer+' img').evaluateAll(els=>Promise.all(els.map(img=>img.decode())));
      if(index===2) assert.equal(await walk.locator('.room img').last().evaluate(el=>getComputedStyle(el).opacity),'1');
      if(index===4) assert.equal(await walk.locator('.stop-4 h2').innerText(),'One song, multiple rooms.');
      if(index===3||index===4){
        await click('.stop-'+index+' a');
        const view=index===3?'life':'rooms';
        await page.locator('#view-'+view+'.selected').waitFor();
        assert.equal(new URL(page.url()).hash,'#tour');
        await page.evaluate(()=>window.scrollTo(0,0));
      }
    }
    await click(compact?'.walk-pager a':'.walk-skip');
    const next=()=>click('.routine-body button.home-cta');
    await next();
    await page.locator('.routine-body select').selectOption('90');
    await next();
    const scene=page.locator('.demo-scene');
    assert.equal(await scene.getAttribute('data-lights'),'on');
    assert.equal(await scene.locator('time').innerText(),'90s');
    await next();
    assert.equal(await scene.getAttribute('data-lights'),'off');
    await page.waitForFunction(()=>{
      const img=document.querySelector('.porch-off');
      return img.naturalWidth===1000 && getComputedStyle(img).opacity==='1';
    });
    await next();
    await next();
    await click('.routine-body .text-action');
    assert.match(await page.locator('.routine-body').innerText(),/No changes made/);
    await next();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(width<=970) await click('.th-open');
    await click('.th-head nav a[href="/#compare"]');
    assert.equal(new URL(page.url()).hash,'#compare');
    assert.deepEqual(await page.locator('#compare h3').allTextContents(),['Tara Home','Amazon Alexa','Google Home']);
    await click('#compare a[href="#tour"]');
    if(compact) assert(await page.getByLabel('Explore screens').isVisible());
    else assert(await page.locator('.app-sketch').evaluate(el=>{
      const arrow=el.lastElementChild;
      const tip=new DOMPoint(285,78).matrixTransform(arrow.getScreenCTM());
      const phone=[...document.querySelectorAll('.app-views .demo-phone')].find(el=>el.offsetWidth).getBoundingClientRect();
      const controls=document.querySelector(innerWidth<=960?'.view-picks':'.demo-nav').getBoundingClientRect();
      const label=el.getBoundingClientRect();
      return tip.x>phone.left && tip.x<phone.right && phone.top-tip.y>0 && phone.top-tip.y<15 &&
        (label.top>=controls.bottom||label.right<controls.left);
    }));
    const show=async id=>{
      if(compact) await page.getByLabel('Explore screens').selectOption(id);
      else if(width<=960) await click('[aria-controls="view-'+id+'"]');
    };
    for(const id of ['life','rooms','overview']){
      await show(id);
      const trigger=page.locator('#view-'+id+' .phone-view');
      await trigger.click();
      await page.waitForFunction(id=>{
        const image=document.querySelector('.screen-zoom[open] img');
        return image?.src.endsWith('/'+id+'.png') && image.complete && image.naturalWidth>700;
      },id);
      assert.equal(await page.locator('.screen-zoom').evaluate(d=>d.scrollTop),0);
      await page.locator('.screen-zoom').evaluate(d=>{d.scrollTop=160});
      await click('[aria-label="Close screenshot"]');
      assert(await trigger.evaluate(el=>document.activeElement===el));
    }
    const home=page.locator('#view-overview'),life=page.locator('#view-life'),music=page.locator('#view-rooms');
    const brightness=home.getByLabel('Brightness');
    await home.getByText('Good night').click();
    assert.equal(await brightness.inputValue(),'0');
    assert.equal(await home.locator('.demo-temp output').innerText(),'69°F');
    await home.getByRole('switch').click();
    assert.equal(await brightness.inputValue(),'75');
    await home.getByLabel('Raise temperature').click();
    assert.equal(await home.locator('.demo-temp output').innerText(),'70°F');
    await home.getByLabel('New item').fill('Bread');
    await home.getByLabel('New item').press('Enter');
    const bread=home.getByRole('checkbox',{name:'Bread'});
    await bread.click();
    assert(await bread.isChecked());
    await bread.click();
    assert(!await bread.isChecked());
    await home.getByLabel('Remove Bread').click();
    await show('life');
    await life.getByText('Add 2 to shopping list').click();
    await life.getByText('View shopping list').click();
    assert.equal(await home.getByRole('checkbox').count(),5);
    assert(await home.getByRole('checkbox',{name:'Garlic'}).isVisible());
    await show('life');
    await life.getByLabel('Next recipe').click();
    assert.equal(await life.locator('.meal-title').innerText(),'Avocado toast');
    await life.getByLabel('New reminder').fill('Buy paper');
    await life.getByLabel('New reminder').press('Enter');
    await life.getByRole('checkbox',{name:'Buy paper'}).click();
    await life.getByText('Packing').click();
    await life.getByRole('checkbox',{name:'Charger'}).click();
    assert(await life.getByRole('checkbox',{name:'Charger'}).isChecked());
    await life.getByText('Reminders').click();
    assert(await life.getByRole('checkbox',{name:'Buy paper'}).isChecked());
    await show('rooms');
    assert.equal(await music.locator('audio').getAttribute('src'),null);
    await music.getByRole('checkbox',{name:'Bedroom'}).click();
    assert.equal(await music.locator('.demo-line:last-of-type output').innerText(),'3 rooms');
    await music.getByLabel('Play music preview').click();
    await page.waitForFunction(()=>document.querySelector('#tour audio').currentTime>.07);
    await music.getByLabel('Next track').click();
    await page.waitForFunction(()=>document.querySelector('#tour audio').src.endsWith('evening.mp3')&&document.querySelector('#tour audio').currentTime>.07);
    await music.getByLabel('Mute',{exact:true}).click();
    assert(await music.locator('audio').evaluate(a=>a.muted));
    await music.getByLabel('Pause music').click();
    const demo=page.locator('#tour');
    if(compact) await show('scenes');
    else await demo.getByText('Devices & scenes').click();
    const scenes=demo.locator('#view-scenes'), energy=demo.locator('#view-energy'), security=demo.locator('#view-security');
    await scenes.getByText('Movie night').click();
    assert.equal(await brightness.inputValue(),'10');
    assert.equal(await scenes.getByLabel('Blinds').inputValue(),'0');
    assert(await scenes.getByRole('switch').isChecked());
    await scenes.getByLabel('Humidity target').press('ArrowRight');
    assert.equal(await scenes.getByLabel('Humidity target').inputValue(),'46');
    await scenes.getByLabel('Living room TV remote').click();
    await scenes.getByLabel('Next channel').click();
    await scenes.getByLabel('Volume up').click();
    await scenes.getByLabel('Play TV').click();
    assert.match(await scenes.locator('.tv-screen').innerText(),/Garden[\s\S]*Playing · Volume 30/);
    await scenes.getByLabel('TV power').click();
    await scenes.getByText('Scenes',{exact:true}).click();
    assert(!await scenes.getByRole('switch').isChecked());
    await show('energy');
    const photos=new Set();
    const houseImage=energy.locator('.solar-cover img');
    await houseImage.evaluate(img=>img.decode());
    for(const [period,value] of [['Night','0.0'],['Morning','1.8'],['Noon','5.6']]){
      await energy.getByRole('button',{name:period}).click();
      const sample=await houseImage.evaluate(img=>{
        const photo=img.getBoundingClientRect(),box=img.parentElement.getBoundingClientRect();
        const row=(box.y+box.height/2-photo.y)/photo.height;
        const c=document.createElement('canvas');c.width=80;c.height=45;
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,Math.round(row*img.naturalHeight-225),800,450,0,0,80,45);
        const pixels=ctx.getImageData(0,0,80,45).data;
        return {row:Math.floor(row*3),green:pixels.filter((_,i)=>i%4===1).reduce((a,b)=>a+b)/3600};
      });
      photos.add(sample.row);
      if(period==='Night'){
        assert.equal(sample.row,2);
        assert(sample.green<85);
        assert.match(await energy.innerText(),/Battery to home/);
      }
      assert.equal(await energy.locator('.solar-cover strong').innerText(),value+' kW');
    }
    assert.equal(photos.size,3);
    for(const name of ['Robot vacuum','Lawn mower']){
      const robot=energy.getByRole('group',{name});
      const control=action=>robot.getByRole('button',{name:action}).click();
      const point=()=>energy.locator('.robot-marker').getAttribute('transform');
      await control('Map');
      const dock=await point();
      await control('Start');
      await page.waitForFunction(home=>document.querySelector('.robot-marker').getAttribute('transform')!==home,dock);
      await control('Pause');
      const paused=await point();
      await page.waitForTimeout(220);
      assert.equal(await point(),paused);
      await control('Resume');
      await control('Dock');
      assert.equal(await point(),dock);
      assert.equal(await robot.locator('output').innerText(),'Docked');
    }
    await energy.getByText('Energy',{exact:true}).click();
    assert(await houseImage.isVisible());
    await show('security');
    await security.getByText('Ring doorbell').click();
    assert(await security.getByText('Someone rang').isVisible());
    await security.getByLabel('Open front door').click();
    assert(await security.getByLabel('Lock front door').isDisabled());
    await security.getByLabel('Open kitchen window').click();
    assert(await security.getByText('2 sensors open').isVisible());
    await security.getByLabel('Acknowledge battery alert').click();
    assert(await security.getByText('Battery alert acknowledged').isVisible());
    if(compact) await show('overview');
    else await demo.getByText('Daily life').click();
    assert.equal(await brightness.inputValue(),'10');
    await click('.demo-reset button');
    assert.equal(await brightness.inputValue(),'75');
    assert.equal(await music.locator('audio').getAttribute('src'),null);
    await show('overview');
    assert.equal(await home.getByRole('checkbox').count(),3);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.evaluate(()=>window.scrollTo(0,0));
    await click('.home-intro a[href="#compatibility"]');
    assert.equal(new URL(page.url()).hash,'#compatibility');
    const groups=page.locator('#compatibility details');
    assert.equal(await groups.count(),3);
    for(const group of await groups.all()){
      await group.locator('summary').click();
      assert(await group.locator('dd').isVisible());
    }
    const compatibility=await page.locator('.compat-groups').innerText();
    for(const device of ['Lutron RadioRA 2','Control4','Philips Hue','Matter','Zigbee','Z-Wave']) assert(compatibility.includes(device));
    const devices=page.locator('#connections');
    assert.equal(await devices.locator('.connect-extras li').count(),10);
    await devices.scrollIntoViewIfNeeded();
    assert.deepEqual(await devices.locator('h4').allTextContents(),['Robotic lawn mowers','Solar & home batteries','Security cameras']);
    await devices.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
    const robot=page.locator('#future');
    assert((await devices.boundingBox()).y<(await robot.boundingBox()).y);
    const labels=robot.locator('figcaption span');
    assert.deepEqual(await labels.allTextContents(),['1X NEO','Figure 03','Tesla Optimus']);
    await robot.locator('img').scrollIntoViewIfNeeded();
    await robot.locator('img').evaluate(img=>img.decode());
    assert(await robot.locator('img').evaluate(img=>img.currentSrc.endsWith('/robot-concepts.webp') &&
      img.clientWidth===img.parentElement.clientWidth && Math.abs(img.clientWidth/img.clientHeight-img.naturalWidth/img.naturalHeight)<.03));
    assert(await labels.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth)));
    for(const name of ['Tesla Optimus','1X NEO','Figure','doesn’t connect']) assert((await robot.innerText()).includes(name));
    await click('#future .home-cta');
    assert.match(await robot.locator('figcaption').innerText(),/Fresh towels/);
    assert.equal(await robot.locator('.route-plan').getAttribute('aria-hidden'),'false');
    assert.equal(await robot.locator('img').getAttribute('aria-hidden'),'true');
    const routes=new Set();
    const sceneHeight=await robot.evaluate(el=>el.offsetHeight);
    for(const [name,trigger,item] of [['Laundry','dryer','Laundry basket'],['Movie night','movie night','Blanket'],['Guests','calendar','Fresh towels']]){
      const pick=robot.getByRole('button',{name,exact:true});
      await pick.click();
      assert.equal(await pick.getAttribute('aria-pressed'),'true');
      const prompt=compact?{'Laundry':'Dryer stops','Movie night':'movie night','Guests':'Guests at 6'}[name]:trigger;
      assert((await robot.getByRole('list').innerText()).includes(prompt));
      assert((await robot.locator('figcaption').innerText()).startsWith(item));
      assert.equal(await robot.evaluate(el=>el.offsetHeight),sceneHeight);
      routes.add(await robot.locator('.route-line').getAttribute('d'));
    }
    assert.equal(routes.size,3);
    await click('#future .home-cta');
    assert.equal(await robot.locator('.route-plan').getAttribute('aria-hidden'),'true');
    assert.equal(await robot.locator('img').getAttribute('aria-hidden'),'false');
    assert.equal(await page.locator('#devices li').count(),8);
    assert.equal(await page.locator('#agents li').count(),6);
    await click('#layer summary');
    assert.match(await page.locator('#layer').innerText(),/approval/);
    assert.match(await page.locator('#layer').innerText(),/routine failures/);
    assert.deepEqual(await page.locator('#emotion li a').evaluateAll(links=>links.map(a=>a.pathname)),['/configurator/','/guides/','/setup/']);
    for(const [id,price] of [['kit','$4,999'],['camera-kit','$9,999']]){
      await click('#'+id+' .home-cta');
      await page.locator('#tara-bedrooms').waitFor();
      assert.equal(await page.locator('.tara-cfg-preview-price strong').innerText(),price);
      await page.goto(host.origin+'/#pricing');
    }
    assert.deepEqual(errors,[]);
    console.log(width,'passed');
    await page.close();
  }
} finally {
  await browser.close();
}
