import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const host = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(host.hostname) || host.origin==='https://tarahome.ai');
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  for (const [width,height] of [[320,568],[375,667],[390,844],[430,932],[844,390]]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===390?3:2,
      isMobile:true,hasTouch:true,serviceWorkers:'block'});
    page.setDefaultTimeout(8000);
    await page.route('**/*',route=>{
      const req=route.request();
      return req.method()==='GET' && new URL(req.url()).origin===host.origin ? route.continue() : route.abort();
    });
    await page.goto(host.href);
    await page.evaluate(()=>document.fonts.ready);
    const tap=selector=>page.locator(selector).tap();
    const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    await fits();
    if(width<height){
      assert.match(await page.locator('.home-photo').evaluate(el=>el.currentSrc),/arrival-900\.webp$/);
      assert(!await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/arrival-1800.webp'))));
    }
    const ratios=await page.locator('.room img').evaluateAll(async images=>{
      await Promise.all(images.map(image=>image.decode()));
      return images.map(image=>image.naturalWidth/image.naturalHeight);
    });
    assert.equal(ratios.length,2);
    assert.equal(ratios[0],ratios[1]);
    assert(await page.locator('.walk-pager').isVisible());
    assert(await page.locator('.walk-track').evaluate(el=>el.offsetHeight===el.firstElementChild.offsetHeight));
    const cdp=await page.context().newCDPSession(page);
    const swipe=async(x,y,dx,dy)=>{
      const send=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,
        touchPoints:type==='touchEnd'?[]:[{x:x+t*dx,y:y+t*dy}]});
      await send('touchStart',0);
      for(let i=1;i<=6;i++)await send('touchMove',i/6);
      await send('touchEnd',1);
    };
    const y=height>500?148:115;
    await swipe(width/2+70,y,-140,3);
    await page.locator('.walk-stage[data-stop="1"]').waitFor();
    await swipe(width/2-70,y,140,3);
    await page.locator('.walk-stage[data-stop="0"]').waitFor();
    await page.waitForFunction(()=>scrollY===0);
    await tap('.walk-pager button:last-child');
    await page.locator('.walk-stage[data-stop="1"]').waitFor();
    await tap('.walk-pager button:first-child');
    await page.locator('.walk-stage[data-stop="0"]').waitFor();
    if(width===390){
      await tap('.watch-link');
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.1);
      await tap('[aria-label="Close video"]');
      await swipe(width/2,410,5,-180);
      await page.waitForFunction(()=>scrollY>50);
    }
    await page.goto(host.origin+'/#tour');
    const picker=page.getByLabel('Explore screens');
    await tap('#view-overview .demo-switch');
    await picker.selectOption('scenes');
    await page.locator('#view-scenes').getByRole('button',{name:'Movie night'}).tap();
    await picker.selectOption('energy');
    await fits();
    assert(await page.locator('#view-energy .demo-panel').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    for(const id of ['security','rooms','life','overview']){
      await picker.selectOption(id);
      await page.locator('#view-'+id+'.selected').waitFor();
      await fits();
    }
    const brightness=page.locator('#view-overview').getByLabel('Brightness');
    assert.equal(await brightness.inputValue(),'10');
    await tap('.demo-reset button');
    assert.equal(await brightness.inputValue(),'75');
    if(width<=730){
      const kits=page.locator('.kit-options article');
      const [ai,camera]=await kits.evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()));
      assert(Math.abs(ai.top-camera.top)<2 && ai.right<camera.left);
      await tap('.kit-specs summary');
      assert.match(await page.locator('.kit-specs').innerText(),/16 GB RAM/);
      await tap('.kit-specs summary');
      await tap('#camera-kit .home-cta');
      const price=page.locator('.tara-cfg-preview-price strong');
      assert.equal(await price.innerText(),'$9,999');
      await fits();
      if(height>=667){
        const cta=await page.locator('.tara-cfg-stage-actions button').boundingBox();
        const priceBar=await page.locator('.tara-cfg-plan-preview').boundingBox();
        assert(cta.y+cta.height<=priceBar.y && priceBar.y+priceBar.height<=height+1);
      }
      await page.getByRole('button',{name:/^Single-family home/}).tap();
      await page.getByRole('button',{name:'Continue'}).tap();
      await page.getByRole('button',{name:/^Recommend the core/}).waitFor();
      await fits();
    }
    console.log(width,height,'touch passed');
    await page.close();
  }
} finally {
  await browser.close();
}
