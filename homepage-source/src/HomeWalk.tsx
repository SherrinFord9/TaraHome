import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {PhotoNote} from './PhotoNote';
import {
  ArrowLeft, ArrowRight, ArrowDown, ArrowUpRight, Cctv, DoorOpen, House, Lightbulb,
  Moon, Pause, Play, Server, Speaker, Sun, Tablet, ThermometerSun
} from 'lucide-react';

const real = '/assets/images/real/';
const scenes = [
  {name:'Coming home', icon:DoorOpen, image:'arrival', alt:'A front porch and windows lit up at dusk', status:'Entry lights on', time:'6:42 PM'},
  {name:'Good night', icon:Moon, image:'evening', alt:'A lamp lighting a quiet living room', status:'Lights dimmed to 10%', time:'10:15 PM'},
  {name:'Morning', icon:Sun, image:'morning', alt:'Morning light falling across a sofa and houseplants', status:'Living room set to 70°F', time:'7:00 AM'}
];
const stops = [
  {name:'Home', icon:House},
  {name:'Front door', icon:Cctv, title:'Who’s at the door?', brief:'See the porch from your phone.', copy:'Check the porch camera right from your phone.', link:'Camera kit', href:'/camera-kit/'},
  {name:'Lights', icon:Lightbulb, title:'A little light on arrival.', brief:'Open the door. Lights on.', copy:'Open the door after sunset. The living room lights up.', link:'Try a routine', href:'#how-it-works'},
  {name:'Tara Life', icon:Tablet, title:'What’s for dinner?', brief:'One recipe. A shared shopping list.', copy:'Pick a recipe on the tablet. Take the shopping list with you.', link:'Explore the app', href:'#tour', screen:1},
  {name:'Music', icon:Speaker, title:'One song, multiple rooms.', brief:'Group compatible speakers in Music Assistant.', copy:'Group compatible speakers throughout your home in Music Assistant.', link:'See the controls', href:'#tour', screen:2},
  {name:'Local AI', icon:Server, title:'Your AI lives here.', brief:'Local routines work offline.', copy:'This mini PC runs Tara at home. Local routines keep working without internet.', link:'Inside the kit', href:'#devices'}
];
const last=stops.length-1;
const idleDelay=7000;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function blend(p:number,from:number,to:number){
  const x=clamp((p-from)/(to-from));
  return x*x*(3-2*x);
}

export function HomeWalk({children,showScreen}:{children:ReactNode;showScreen:(index:number)=>void}){
  const track=useRef<HTMLElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const manual=useRef(0);
  const swipe=useRef<{x:number;y:number;stop:number}|null>(null);
  const repaint=useRef<()=>void>(()=>{});
  const [active,setActive]=useState(0);
  const [preset,setPreset]=useState(0);
  const [paused,setPaused]=useState(false);
  const scene=scenes[preset];
  const Current=[Lightbulb,Moon,ThermometerSun][preset];

  useEffect(()=>{
    const root=track.current!, view=stage.current!;
    const find=(name:string)=>view.querySelector<HTMLElement>('.'+name)!;
    const approach=find('approach'),porchCam=find('porch'),room=find('room');
    const speaker=find('sound'),pc=find('brain'),tablet=find('walk-tablet'),mobile=find('walk-phone');
    const progress=find('walk-progress');
    const lit=room.lastElementChild as HTMLElement, music=mobile.lastElementChild as HTMLElement;
    let frame=0, previous=-1, start=0, travel=0, tick=0;
    function paint(p:number){
      if(p===previous)return;
      const stop=Math.round(p);
      if(stop!==Math.round(previous))setActive(stop);
      previous=p;
      progress.style.transform='scaleX('+p/last+')';
      const porch=blend(p,.04,.98),inside=blend(p,1.05,1.98);
      const screen=blend(p,2.1,2.96),audio=blend(p,3.12,3.98),server=blend(p,4.08,4.98);
      // Scroll controls movement. CSS finishes the dissolve even if scrolling
      // stops exactly at a boundary between two photos.
      approach.style.transform='scale('+(1+.37*porch)+')';
      porchCam.style.transform='scale('+(1.14-.14*porch+.24*inside)+')';
      room.style.transform='scale('+(1.14-.14*inside+.05*screen)+')';
      lit.style.opacity=String(blend(p,1.67,1.98));
      room.style.setProperty('--dim',String(screen));
      speaker.style.transform='scale('+(1.15-.15*audio+.16*server)+')';
      pc.style.transform='scale('+(1.15-.15*server)+')';
      const drop=blend(p,3.13,3.64);
      tablet.style.transform='translate('+(-6*drop)+'%,'+((1-screen)*22+drop*12)+'%) rotate('+(-7+7*screen-4*drop)+'deg) scale('+(.74+.26*screen-.13*drop)+')';
      const phone=blend(p,2.35,3);
      mobile.style.transform='translate('+((1-phone)*11-12*audio)+'%,'+((1-phone)*12-15*server)+'%) rotate('+(9-6*phone-3*audio)+'deg) scale('+(.79+.21*audio)+')';
      music.style.transform='translateX('+(1-audio)*100+'%)';
    }
    function update(now:number){
      frame=0;
      if(travel<=1){paint(manual.current);return}
      const target=clamp((window.scrollY-start)/travel)*last;
      const delta=target-previous;
      // Ease small wheel steps, never intercept scrolling or trail an anchor jump.
      const dt=tick?Math.min(50,now-tick):16;
      if(previous<0 || target===0 || target===last || Math.abs(delta)>.65 || Math.abs(delta)<.002){
        paint(target);
        tick=0;
        return;
      }
      tick=now;
      paint(previous+delta*(1-Math.exp(-dt/38)));
      request();
    }
    function request(){
      if(frame || (previous===last && window.scrollY>=start+travel && travel>1))return;
      frame=requestAnimationFrame(update);
    }
    function measure(){
      travel=root.offsetHeight-view.offsetHeight;
      start=window.scrollY+root.getBoundingClientRect().top-(parseFloat(getComputedStyle(view).top)||0);
      request();
    }
    const size=new ResizeObserver(measure);
    size.observe(root);size.observe(view);
    window.addEventListener('scroll',request,{passive:true});
    repaint.current=()=>paint(manual.current);
    measure();
    return ()=>{
      size.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',request);
      repaint.current=()=>{};
    };
  },[]);

  const jump=useCallback((i:number)=>{
    const root=track.current!;
    const distance=root.offsetHeight-stage.current!.offsetHeight;
    if(distance<=1){
      manual.current=i;
      repaint.current();
    }else{
      const header=parseFloat(getComputedStyle(stage.current!).top);
      window.scrollTo({top:window.scrollY+root.getBoundingClientRect().top-header+distance*i/last,behavior:'smooth'});
    }
  },[]);

  useEffect(()=>{
    if(paused || active===last) return;
    const root=track.current!, view=stage.current!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let timer=0;
    let pressed=false;
    function schedule(){
      clearTimeout(timer);
      if(pressed || document.hidden || motion.matches) return;
      timer=window.setTimeout(()=>{
        // Never pull a visitor back from the app, a fragment link or a dialog.
        const top=parseFloat(getComputedStyle(view).top);
        if(!Number.isFinite(top) || root.offsetHeight<=view.offsetHeight+1 ||
           Math.abs(view.getBoundingClientRect().top-top)>1 ||
           document.querySelector('dialog[open],.th-head[data-open],:focus-visible:not(body):not(.walk-play)') ||
           view.querySelector('.home-intro a:hover,.watch-link:hover,.walk-copy a:hover')) return;
        jump(active+1);
      },idleDelay);
    }
    const down=()=>{pressed=true;schedule()};
    const up=()=>{pressed=false;schedule()};
    const events=['scroll','wheel','pointermove','keydown','focusin','focusout','resize','visibilitychange'];
    for(const event of events)window.addEventListener(event,schedule,{passive:true,capture:true});
    window.addEventListener('pointerdown',down);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
    motion.addEventListener('change',schedule);
    schedule();
    return ()=>{
      clearTimeout(timer);
      for(const event of events)window.removeEventListener(event,schedule,true);
      window.removeEventListener('pointerdown',down);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      motion.removeEventListener('change',schedule);
    };
  },[active,paused,jump]);
  const toggleLabel=active===last?'Replay tour':paused?'Resume automatic tour':'Pause automatic tour';
  return <section className="walk-track" id="top" ref={track} aria-label="Tara Home tour">
    <div className="walk-stage" ref={stage} data-stop={active}>
      <div className="home-hero"
        onTouchStart={e=>{
          const finger=e.touches[0];
          swipe.current=e.touches.length===1 && !(e.target as Element).closest('button,a,dialog')
            ? {x:finger.clientX,y:finger.clientY,stop:active} : null;
        }}
        onTouchCancel={()=>{swipe.current=null}}
        onTouchEnd={e=>{
          const start=swipe.current;
          swipe.current=null;
          if(!start || start.stop!==active || e.touches.length)return;
          const dx=e.changedTouches[0].clientX-start.x;
          const dy=e.changedTouches[0].clientY-start.y;
          if(Math.abs(dx)<55 || Math.abs(dx)<2*Math.abs(dy))return;
          const next=active-Math.sign(dx);
          if(next>=0 && next<=last)jump(next);
        }}>
        <div data-layer="" className="walk-image approach">
          <picture key={preset}>
            <source media="(max-width:730px) and (orientation:portrait)" srcSet={real+scene.image+'-900.webp'}/>
            <img className={'home-photo '+scene.image} src={real+scene.image+'-1800.webp'}
              srcSet={real+scene.image+'-900.webp 900w, '+real+scene.image+'-1800.webp 1800w'} sizes="100vw" alt={scene.alt} fetchPriority="high"/>
          </picture>
          {preset===0&&<PhotoNote at="arrival" text="Welcome home"/>}
        </div>
        <div data-layer="" className="walk-image porch" aria-hidden="true">
          <img src={real+'outside-1000.webp'} alt="" fetchPriority="low"/>
        </div>
        <div data-layer="" className="walk-image room" aria-hidden="true">
          {/* Both exposures must have the same crop as the lamp fades on. */}
          <img src={real+'evening-off-1800.webp'} alt="" fetchPriority="low"/>
          <img src={real+'evening-1800.webp'} alt="" fetchPriority="low"/>
        </div>
        <div data-layer="" className="walk-image sound" aria-hidden="true">
          <img src={real+'speaker-1000.webp'} alt="" fetchPriority="low"/>
        </div>
        <div data-layer="" className="walk-image brain" aria-hidden="true">
          <img src="/assets/generated/product-gallery/tara-local-pc-hub-server-1400.webp" alt="" fetchPriority="low"/>
        </div>

        <div data-layer="" className="walk-tablet" aria-hidden="true">
          <img src="/assets/images/tour/tablet.webp" width="1400" height="1000" alt="" fetchPriority="low"/>
        </div>
        <div data-layer="" className="walk-phone" aria-hidden="true">
          <img src="/assets/images/tour/overview.webp" alt="" fetchPriority="low"/>
          <img src="/assets/images/tour/rooms.webp" alt="" fetchPriority="low"/>
        </div>
        <div data-caption="" className="home-intro" aria-hidden={active!==0}>
          <h1 id="th-title">A smart home kit<br/>that learns <em>your<br/> routines.</em></h1>
          <p>Keep your <a href="#compatibility">compatible devices</a>.<br/><strong className="wide-copy">No new cables in your walls.</strong><strong className="phone-only">No new cables.</strong></p>
          <div className="home-actions">
            <a href="/configurator/" className="home-cta lime">Plan my home <ArrowRight/></a>
            {children}
          </div>
        </div>
        {stops.slice(1).map(({name,title,copy,brief,link,href,screen,icon:Icon},i)=>
          <div key={name} data-caption="" className={'walk-copy stop-'+(i+1)} aria-hidden={active!==i+1}>
            <span className="walk-place"><Icon size={21}/>{name}</span>
            <h2>{title}</h2>
            <p><span className="wide-copy">{copy}</span><span className="phone-only">{brief}</span></p>
            <a className="line-link" href={href} onClick={()=>{if(screen!=null)showScreen(screen)}}>{link}<ArrowUpRight/></a>
          </div>
        )}
        <div className="scene-bar" aria-hidden={active!==0}>
          <div className="scene-picks" role="group" aria-label="Choose an example scene">
            {scenes.map(({name,icon:Icon},i)=><button key={name} type="button" aria-label={name} title={name} onClick={()=>setPreset(i)} aria-pressed={preset===i}><Icon/><span>{name}</span></button>)}
          </div>
          <div className="scene-state" aria-live="polite"><Current/><span key={preset}>{scene.status}</span><time>{scene.time}</time></div>
        </div>
      </div>
      <nav className="walk-nav" aria-label="Inside the house">
        <button type="button" className="walk-play" title={toggleLabel} aria-label={toggleLabel}
          onClick={()=>{if(active===last){setPaused(false);jump(0)}else setPaused(!paused)}}>
          {active===last||paused?<Play size={17} fill="currentColor"/>:<Pause size={17} fill="currentColor"/>}
        </button>
        <div className="walk-stops">
          <span className="walk-progress"/>
          {stops.map(({name,icon:Icon},i)=><button type="button" key={name} aria-label={name} title={name}
            aria-current={active===i?'step':undefined} onClick={()=>jump(i)}><Icon size={21}/><span>{name}</span></button>)}
        </div>
        <a href="#how-it-works" className="walk-skip">{active===last?'Try a routine':'Skip tour'} <ArrowDown size={17}/></a>
        <div className="walk-pager">
          {active===0
            ? <a href="#how-it-works">Skip tour <ArrowDown size={16}/></a>
            : <button type="button" onClick={()=>jump(active-1)}><ArrowLeft size={18}/>{stops[active-1].name}</button>}
          {active===last
            ? <a href="#how-it-works">Try a routine <ArrowDown size={18}/></a>
            : <button type="button" onClick={()=>jump(active+1)}>{stops[active+1].name}<ArrowRight size={19}/></button>}
        </div>
      </nav>
    </div>
  </section>
}
