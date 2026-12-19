import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {
  ArrowRight, ArrowDown, ArrowUpRight, Cctv, DoorOpen, House, Lightbulb,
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
  {name:'Front door', icon:Cctv, title:'Who’s at the door?', copy:'Check the porch camera right from your phone.', link:'Camera kit', href:'/camera-kit/'},
  {name:'Lights', icon:Lightbulb, title:'A little light on arrival.', copy:'Open the door after sunset. The living room lights up.', link:'Try a routine', href:'#how-it-works'},
  {name:'Tara Life', icon:Tablet, title:'What’s for dinner?', copy:'Pick a recipe on the tablet. Take the shopping list with you.', link:'Explore the app', href:'#tour', screen:1},
  {name:'Music', icon:Speaker, title:'One song, multiple rooms.', copy:'Group compatible speakers throughout your home in Music Assistant.', link:'See the controls', href:'#tour', screen:2},
  {name:'Local AI', icon:Server, title:'Your AI lives here.', copy:'This mini PC runs Tara at home. Local routines keep working without internet.', link:'Inside the kit', href:'#devices'}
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
    const captions=Array.from(view.querySelectorAll<HTMLElement>('[data-caption]'));
    const progress=view.querySelector<HTMLElement>('.walk-progress')!;
    let frame=0, previous=-1;
    function paint(){
      frame=0;
      const travel=root.offsetHeight-view.offsetHeight;
      // Short screens and reduced motion use the same stops as a manual gallery.
      const p=travel>1?clamp(view.offsetTop/travel)*last:manual.current;
      if(p===previous)return;
      previous=p;
      setActive(Math.round(p));
      progress.style.transform='scaleX('+p/last+')';
      const porch=blend(p,.14,.86),inside=blend(p,1.22,1.93);
      const screen=blend(p,2.35,3),audio=blend(p,3.21,3.94),server=blend(p,4.24,4.92);
      // Keep the camera moving between stops. The same living room stays in
      // place while the light, tablet and phone move on separate planes.
      function layer(el:HTMLElement,alpha:number,transform:string){
        el.style.visibility=alpha===0?'hidden':'visible';
        el.style.opacity=String(alpha);
        el.style.transform=transform;
      }
      // Reveal the camera from the front door, then pass through the lens.
      // The full-frame image behind each iris prevents double exposure.
      layer(approach,porch<1?1:0,'scale('+(1+.94*porch)+')');
      layer(porchCam,porch>0&&inside<1?1:0,'scale('+(1.16-.16*porch+.61*inside)+')');
      porchCam.style.clipPath='circle('+porch*105+'% at 70% 46%)';
      layer(room,inside>0&&audio<1?1:0,'scale('+(1.20-.2*inside+.05*screen)+')');
      room.style.clipPath='circle('+inside*115+'% at var(--lens))';
      room.style.setProperty('--lit',String(blend(p,1.67,1.98)));
      room.style.setProperty('--dim',String(screen));
      layer(speaker,server<1&&audio>0?1:0,'scale('+(1.25-.25*audio+.22*server)+')');
      speaker.style.clipPath='inset(0 0 0 '+100*(1-audio)+'%)';
      layer(pc,server>0?1:0,'translateY('+100*(1-server)+'%)');
      // Slide the speaker shelf out as the server shelf rises underneath.
      speaker.style.translate='0 '+(-server*100)+'%';
      const drop=blend(p,3.13,3.64);
      layer(tablet,screen*(1-drop**3),'translate('+(-15*drop)+'%,'+((1-screen)*93+drop*168)+'%) rotate('+(-7+7*screen-6*drop)+'deg) scale('+(.74+.26*screen)+')');
      const phone=blend(p,2.59,3.06);
      layer(mobile,phone*(1-blend(p,4.16,4.56)),'translate('+((1-phone)*112-12*audio)+'%,'+((1-phone)*42-143*server)+'%) rotate('+(9-6*phone-3*audio)+'deg) scale('+(.79+.21*audio)+')');
      mobile.style.setProperty('--music',String(audio));
      captions.forEach((caption,i)=>{
        const d=p-i;
        caption.style.opacity=String(1-blend(Math.abs(d),.27,.5));
        caption.style.transform='translateY('+(-Math.sign(d)*blend(Math.abs(d),.12,.5)*55)+'px)';
      });
    }
    function request(){if(!frame)frame=requestAnimationFrame(paint)}
    const size=new ResizeObserver(request);
    size.observe(root);size.observe(view);
    window.addEventListener('scroll',request,{passive:true});
    repaint.current=paint;
    paint();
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
      <div className="home-hero">
        <div data-layer="" className="walk-image approach">
          <img className={'home-photo '+scene.image} key={preset} src={real+scene.image+'-1800.webp'}
            srcSet={real+scene.image+'-900.webp 900w, '+real+scene.image+'-1800.webp 1800w'} sizes="100vw" alt={scene.alt} fetchPriority="high"/>
        </div>
        <div data-layer="" className="walk-image porch" aria-hidden="true">
          <img src={real+'outside-1000.webp'} alt="" fetchPriority="low"/>
        </div>
        <div data-layer="" className="walk-image room" aria-hidden="true">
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
          <p>Keep your <a href="#compatibility">compatible devices</a>.<br/><strong>No new cables in your walls.</strong></p>
          <div className="home-actions">
            <a href="/configurator/" className="home-cta lime">Plan my home <ArrowRight/></a>
            {children}
          </div>
        </div>
        {stops.slice(1).map(({name,title,copy,link,href,screen,icon:Icon},i)=>
          <div key={name} data-caption="" className={'walk-copy stop-'+(i+1)} aria-hidden={active!==i+1}>
            <span className="walk-place"><Icon size={21}/>{name}</span>
            <h2>{title}</h2>
            <p>{copy}</p>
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
      </nav>
    </div>
  </section>
}
