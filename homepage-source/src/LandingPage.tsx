import {useEffect, useRef, useState} from 'react';
import {
  ArrowRight, ArrowUpRight, Check, Plus, X,
  Play, Lightbulb, DoorOpen, ShieldCheck,
  BellRing, Server, Camera, RotateCcw, PackageOpen, PanelsTopLeft, Smartphone,
  Thermometer, ScanLine, AppWindow, Activity, Radio, Mic, Cpu, ScanEye, Wrench,
  Tv, Speaker, Blinds, LockKeyhole, Bot, Droplets, Plug, Fan, Warehouse, AirVent,
  CalendarDays, WashingMachine, Moon, Home, Clock, Cable, Wifi
} from 'lucide-react';

import {HomeWalk} from './HomeWalk';
import {AppTour} from './AppTour';
import {PhotoNote} from './PhotoNote';

const photography = '/assets/images/real/';
const products = '/assets/generated/product-gallery/';
const films = [
  {title:'Home tour', file:'tara-next-decade'},
  {title:'Lighting demo', file:'tara-in-action'}
];
function WatchDemo(){
  const player = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const captions = useRef<HTMLTrackElement>(null);
  const [current,setCurrent] = useState(0);
  const [failed,setFailed] = useState(false);
  function open(index:number){
    const clip = video.current!;
    if(!player.current!.open) player.current!.showModal();
    setCurrent(index);
    setFailed(false);
    // Keep play() inside the user gesture for Safari. No media requests before then.
    const source = '/assets/video/'+films[index].file;
    captions.current!.src = source+'.en.vtt';
    clip.src = source+'.mp4';
    clip.play().catch(() => { if(clip.error) setFailed(true) });
  }
  function stop(){
    const clip = video.current!;
    clip.pause();
    captions.current!.removeAttribute('src');
    clip.removeAttribute('src');
    clip.load();
  }
  return <>
    <button type="button" className="watch-link" aria-haspopup="dialog" onClick={()=>open(0)}>
      <Play className="watch-icon" size={16} fill="currentColor"/>See how it works
      <svg className="watch-sketch" aria-hidden="true" viewBox="0 0 392 77" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path className="watch-pointer" d="M62 54 C21 67 11 46 10 6 M1 26 L10 6 L25 23"/>
        <path className="watch-compact" d="M62 54 C2 77 3 21 43 34 Q77 44 80 6 M65 20 L80 6 L91 24"/>
        <g transform="rotate(-5 204 42)">
          <path d="M76 18 Q72 81 89 30 Q86 86 106 16 M118 37 C112 28 98 57 107 53 Q111 52 117 36 Q112 63 125 49 M134 21 Q118 73 140 47 M123 34 L144 32 M155 37 Q152 30 145 41 Q136 60 156 49 M156 54 Q170 3 168 20 Q165 37 159 46 Q177 25 171 48 Q170 56 179 49"/>
          <path d="M193 36 L189 53 Q204 25 200 52 Q216 25 211 49 Q211 56 218 50 M219 46 Q234 42 230 35 Q224 30 219 45 Q215 61 235 47"/>
          <path d="M250 35 Q242 62 256 48 M252 26 L253 24 M260 35 L256 53 Q273 24 269 47 Q267 58 276 49"/>
          <path d="M299 36 C294 28 278 56 289 53 Q294 51 299 35 Q294 62 306 49 M318 37 Q315 28 306 43 Q299 60 319 48 M327 21 Q312 72 332 48 M318 34 L337 33 M337 37 Q330 62 342 49 M340 27 L341 25"/>
        </g>
        <g transform="translate(337 21) rotate(-5)">
          <path d="M15 4 C4 0 4 27 14 19 Q23 10 15 5 Q18 11 25 8 M25 4 L21 20 Q38 -9 34 15 Q32 25 40 17"/>
        </g>
        <path d="M384 11 L377 38 M375 46 L375 47"/>
      </svg>
    </button>
    <dialog ref={player} className="home-film" aria-labelledby="demo-title" onClose={stop}
      onClick={e=>{if(e.target===e.currentTarget)player.current!.close()}}>
      <div className="film-bar">
        <strong id="demo-title">{films[current].title}</strong>
        <button className="swap-film" type="button" onClick={()=>open(1-current)}><Play size={15}/>{films[1-current].title}</button>
        <button type="button" aria-label="Close video" title="Close video" onClick={()=>player.current!.close()}><X/></button>
      </div>
      <video controls playsInline preload="none" ref={video} aria-labelledby="demo-title"
        onLoadedMetadata={e=>{e.currentTarget.textTracks.onchange=()=>{
          const clip=video.current;
          if(clip)clip.toggleAttribute('data-captioned',clip.textTracks[0]?.mode==='showing');
        }}} onError={()=>setFailed(true)}>
        <track kind="captions" ref={captions} srcLang="en" label="English"/>
      </video>
      {failed && <p role="alert">This video couldn’t load. <button type="button" onClick={()=>open(current)}>Try again</button></p>}
    </dialog>
  </>
}

const steps = [
  {icon:DoorOpen,title:'A familiar arrival',copy:'Several evenings in a row, you turn on two lights after opening the garage.',label:'Review suggestion',event:'Garage door opened',detail:'Both entry lights switched on next.'},
  {icon:BellRing,title:'Review your routine',copy:'Tara suggests turning both lights on after dark. How long should they stay on?',label:'Approve routine',event:'When the garage opens',detail:'Only after sunset · Two entry lights'},
  {icon:Lightbulb,title:'Your next arrival',copy:'You open the garage after sunset. Both lights come on until the timer runs out.',label:'Skip ahead',event:'Both lights are on',detail:'Garage door opened after sunset.'},
  {icon:Check,title:'The lights switch off',copy:'Need more time? Just say, “Tara, leave the entry lights on for two minutes.”',label:'Disable and reset',event:'Routine completed',detail:'Both entry lights switched off.'},
  {icon:ShieldCheck,title:'No changes made',copy:'Your suggestion was dismissed. Opening the garage won’t change your lights.',label:'Try again',event:'Suggestion dismissed',detail:'Your existing settings are unchanged.'},
  {icon:ShieldCheck,title:'Routine disabled',copy:'The lights are off. Your next arrival won’t trigger this routine.',label:'Try again',event:'Timer canceled',detail:'Both entry lights switched off.'}
];
function Routine() {
  const [phase, setPhase] = useState(0);
  const [seconds, setSeconds] = useState(59);
  const [remaining, setRemaining] = useState(59);
  const lightsOn = phase===0 || phase===2;
  useEffect(()=>{
    if(phase!==2) return;
    const end=Date.now()+seconds*1000;
    const tick=window.setInterval(()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      setRemaining(left);
      if(!left) setPhase(3);
    },250);
    return ()=>window.clearInterval(tick);
  },[phase,seconds]);
  const step=steps[phase];
  const Icon=step.icon;
  function advance(){
    if(phase===1) setRemaining(seconds);
    if(phase>=3){setPhase(0);setSeconds(59)}else setPhase(phase+1);
  }
  return <section id="how-it-works" className="home-band routine">
    <div className="home-heading" id="features">
      <div><span className="home-label">How it works</span><h2>Your habits, <em>automated.</em></h2></div>
      <p className="wide-copy">Tara builds routines from your habits and asks before starting or updating them. Want a change? Just ask out loud.</p>
    </div>
    <div className="routine-grid">
      <div className="demo-scene" data-lights={lightsOn?'on':'off'}>
        <img loading="lazy" width="1000" height="660" src={photography+'cottage-1000.webp'} alt={'The two porch lights are '+(lightsOn?'on':'off')+' at dusk'}/>
        <img className="porch-off" loading="lazy" width="1000" height="660" src={photography+'cottage-off-1000.webp'} alt=""/>
        <span className="demo-label">Interactive example</span>
        <PhotoNote at="porch" text={lightsOn?'Lights on':'Lights off'}/>
        {phase===2 && <time className="porch-timer" dateTime={'PT'+remaining+'S'}>{remaining}s</time>}
        <div className="event" key={phase} aria-live="polite"><Icon/><div><strong>{step.event}</strong><span>{step.detail}</span></div></div>
      </div>
      <div className="routine-body">
        <div className="steps" aria-hidden="true">{[0,1,2,3].map(i=><i key={i} className={phase>=i && phase<4?'filled':''}/>)}</div>
        <div aria-live="polite">
          <h3>{step.title}</h3>
          <p className={phase<3?'wide-copy':''}>{step.copy}</p>
          {phase<3&&<p className="phone-only">{[
            'Tara noticed you switch on both lights when you get home.',
            'Turn on both lights when the garage opens after sunset?',
            'The lights switch off automatically.'
          ][phase]}</p>}
        </div>
        {phase===1 && <label>Turn lights off after
          <select value={seconds} onChange={e=>setSeconds(Number(e.target.value))}>
            {[30,59,90,120].map(s=><option value={s} key={s}>{s} seconds</option>)}
          </select>
        </label>}
        <div className="home-actions">
          <button type="button" className="home-cta" onClick={advance}>{step.label}{phase>=3?<RotateCcw/>:<ArrowRight/>}</button>
          {phase===1&&<button className="text-action" type="button" onClick={()=>setPhase(4)}>Dismiss</button>}
          {phase===2&&<button className="text-action" type="button" onClick={()=>setPhase(5)}>Disable</button>}
        </div>
      </div>
    </div>
  </section>
}

function Comparison(){
  return <section className="home-band compare" id="compare" aria-labelledby="compare-title">
    <div className="home-heading">
      <div><span className="home-label">Compare assistants</span>
        <h2 id="compare-title">Lights out <em>at bedtime.</em></h2></div>
    </div>
    <div className="phone-only bedtime-photo">
      <img src={photography+'lamp-1000.webp'} alt="A lamp and speaker on a shelf" loading="lazy" width="1000" height="660"/>
      <PhotoNote at="lamp" text="Lights out?"/>
      <span><Moon size={18} aria-hidden="true"/>11:00 PM</span>
    </div>
    <div className="bedtime">
      <article>
        <h3><Home className="phone-only" aria-hidden="true"/>Tara Home</h3>
        <p className="wide-copy">Lights off around 11 p.m., <strong>12 times in 10 days.</strong> Tara found that pattern locally and proposed a routine for our approval.</p>
        <p className="phone-only">Learns your bedtime locally. Asks before automating.</p>
        <a className="line-link" href="#tour">See the app <ArrowRight/></a>
      </article>
      <div>
        <article><h3><Lightbulb className="phone-only" aria-hidden="true"/>Amazon Alexa</h3>
          <p><span className="wide-copy">Use a Routine or let </span><span className="phone-only">Routines or </span><a href="https://developer.amazon.com/en-US/blogs/alexa/device-makers/2020/12/Enable-Alexa-to-Proactively-Act-on-Hunches">Alexa Hunches</a><span className="wide-copy"> suggest switching off lights.</span></p>
        </article>
        <article><h3><Clock className="phone-only" aria-hidden="true"/>Google Home</h3>
          <p><span className="wide-copy">Schedule bedtime in the </span><span className="phone-only">Schedules in the </span><a href="https://support.google.com/googlehome/answer/17073749">automation editor</a><span className="wide-copy"> or describe it with eligible Premium plans.</span></p>
        </article>
      </div>
    </div>
    <a className="line-link" href="/compare/"><span className="wide-copy">Compare all four alternatives</span><span className="phone-only">Compare alternatives</span> <ArrowRight/></a>
  </section>
}

const connections = [
  {name:'Robotic lawn mowers',image:'mower-800',integration:'husqvarna_automower',detail:'Cutting, charging or docked?',at:'mower',note:'Mowing'},
  {name:'Solar & home batteries',image:'solar-800',integration:'powerwall',detail:'Track production and charge.',at:'solar',note:'Power from the sun'},
  {name:'Security cameras',image:'outside-640',integration:'reolink',detail:'See who’s on the porch.',at:'camera',note:'Porch cam'}
] as const;
function Compatibility(){
  return <section className="home-band existing" id="compatibility" aria-labelledby="existing-title">
    <div>
      <span className="home-label">Already have a smart home?</span>
      <h2 id="existing-title">Keep <em>what works.</em></h2>
      <p className="wide-copy">Tell us what you own. We’ll check each model for compatibility with Home Assistant before you order.</p>
      <p className="phone-only">We check your devices before you order.</p>
      <a className="line-link" href="/configurator/">Plan around my devices <ArrowRight/></a>
    </div>
    <div className="compat-groups">
      <details><summary><Cable className="phone-only" aria-hidden="true"/>Built-in systems <Plus/></summary><dl>
        <dt>Lutron and Control4</dt>
        <dd>Supported <a href="https://www.home-assistant.io/integrations/lutron/">Lutron RadioRA 2</a> controls can use your repeater. For <a href="https://www.home-assistant.io/integrations/control4/">Control4</a>, we check the local controller and OS version.</dd>
      </dl></details>
      <details><summary><Wifi className="phone-only" aria-hidden="true"/>Lights and wireless sensors <Plus/></summary><dl>
        <dt>Hubs and radios</dt>
        <dd>Keep your <a href="https://www.home-assistant.io/integrations/hue/">Philips Hue</a> Bridge. Compatible <a href="/guides/matter-thread-zigbee-zwave-homeowner-guide/">Zigbee and Z-Wave</a> devices may need a radio or fresh pairing.</dd>
      </dl></details>
      <details><summary><Mic className="phone-only" aria-hidden="true"/>Alexa, Google Home and Apple Home <Plus/></summary><dl>
        <dt>Sharing devices</dt>
        <dd>Use supported <a href="https://www.home-assistant.io/integrations/matter/">Matter devices</a> with Tara and your existing app. Other models depend on the manufacturer’s integration.</dd>
      </dl></details>
    </div>
    <div className="connected-now" id="connections">
      <h3>What else can I connect?</h3>
      <p className="wide-copy">Available today on compatible models.</p>
      <div className="device-grid">{connections.map(({name,image,integration,detail,at,note})=>
        <a key={integration} className="device" href={'https://www.home-assistant.io/integrations/'+integration+'/'}>
          <div><img src={photography+image+'.webp'} loading="lazy" width="800" height="450" alt=""/><PhotoNote at={at} text={note}/></div>
          <h4>{name}<ArrowUpRight aria-hidden="true"/></h4>
          <p className="wide-copy">{detail}</p>
        </a>
      )}</div>
      <ul className="connect-extras" aria-label="More compatible devices">
        {([
          [Bot,'Robot vacuums','Vacuums'],[Tv,'Smart TVs','TVs'],[Speaker,'Speakers','Speakers'],[Blinds,'Motorized blinds','Blinds'],[LockKeyhole,'Smart locks','Locks'],
          [Droplets,'Humidifiers','Humidity'],[Plug,'Smart plugs','Plugs'],[Fan,'Ceiling fans','Fans'],[Warehouse,'Garage doors','Garage'],[AirVent,'Air conditioners','AC']
        ] as const).map(([Icon,label,short])=><li key={label}><Icon aria-hidden="true"/><span className="wide-copy">{label}</span><span className="phone-only">{short}</span></li>)}
      </ul>
      <a href="https://www.home-assistant.io/integrations/" className="line-link">See more compatible devices <ArrowUpRight/></a>
    </div>
    <p className="fine wide-copy">Some devices need internet or a vendor account. We check power, HVAC and camera wiring separately.</p>
    <p className="fine phone-only">Some devices need internet or a vendor account.</p>
  </section>
}

const futureRooms = {
  linen:   {label:'Linen closet', x:66, y:94},
  laundry: {label:'Laundry', x:180, y:94},
  bed:     {label:'Bedroom', x:294, y:94},
  living:  {label:'Living room', x:92, y:222},
  guest:   {label:'Guest room', x:268, y:222}
};
const futureRoutines = [
  {label:'Guests', trigger:CalendarDays, device:Thermometer, brief:['Guests at 6','Warm room','Bring towels'],
    event:'On your calendar: guests at 6 p.m.',
    action:'With your OK, Tara warms the guest room to 70°F.',
    task:'Tara sends your robot with fresh towels at 5:45.',
    item:'Fresh towels', from:futureRooms.linen, to:futureRooms.guest},
  {label:'Laundry', trigger:WashingMachine, device:Lightbulb, brief:['Dryer stops','Light hall','Move laundry'],
    event:'The dryer finishes after dark.',
    action:'Tara lights the hall for your robot.',
    task:'Once the basket reaches your bedroom, Tara turns the lights off.',
    item:'Laundry basket', from:futureRooms.laundry, to:futureRooms.bed},
  {label:'Movie night', trigger:Mic, device:Tv, brief:['Say “movie night”','TV on','Bring blanket'],
    event:'You say, “Tara, it’s movie night.”',
    action:'Tara closes the blinds and turns on the TV.',
    task:'Tara dims the lights once your robot delivers a blanket.',
    item:'Blanket', from:futureRooms.linen, to:futureRooms.living}
];

function FutureHome(){
  const [routine,selectRoutine]=useState(futureRoutines[0]);
  const [route,showRoute]=useState(false);
  const {from,to,item}=routine;
  const path=`M${from.x} ${from.y} V158 H${to.x} V${to.y}`;
  return <section className="home-band future-home" id="future" aria-labelledby="future-title">
    <div className="future-story">
      <span className="home-label"><span className="wide-copy">The next ten years · Future concept</span><span className="phone-only">Future concept</span></span>
      <h2 id="future-title"><span className="wide-copy">Your home and robot, <em>orchestrated by Tara.</em></span><span className="phone-only">Tara <em>and your robot.</em></span></h2>
      <div className="future-picks" role="group" aria-label="Future routines">
        {futureRoutines.map(option=><button key={option.label} type="button"
          aria-pressed={option===routine} aria-controls="future-steps future-scene"
          onClick={()=>{selectRoutine(option);showRoute(true)}}>{option.label}</button>)}
      </div>
      <div id="future-steps" aria-live="polite" aria-atomic="true">
        {futureRoutines.map(({label,trigger:Trigger,device:Device,event,action,task,brief})=>
          <ol key={label} aria-hidden={label!==routine.label}>
            <li><Trigger aria-hidden="true"/><span className="wide-copy">{event}</span><span className="phone-only">{brief[0]}</span></li>
            <li><Device aria-hidden="true"/><span className="wide-copy">{action}</span><span className="phone-only">{brief[1]}</span></li>
            <li><Bot aria-hidden="true"/><span className="wide-copy">{task}</span><span className="phone-only">{brief[2]}</span></li>
          </ol>)}
      </div>
      <button type="button" className="home-cta lime" aria-controls="future-scene" onClick={()=>showRoute(!route)}>
        {route?<>Back to the robots <RotateCcw/></>:<>Preview the route <ArrowRight/></>}
      </button>
    </div>
    <figure id="future-scene" className={route?'show-route':''}>
      <img loading="lazy" src={photography+'robot-concepts.webp'} width="1983" height="793" alt="Concept portraits of 1X NEO, Figure 03 and Tesla Optimus, from left to right" aria-hidden={route}/>
      <div className="route-plan" aria-hidden={!route}>
        <svg viewBox="0 0 360 316" role="img" aria-label={`Example route from the ${from.label.toLowerCase()} to the ${to.label.toLowerCase()}.`}>
          <path fill="#e1e8de" d="M8 8h344v300H8z"/>
          {Object.values(futureRooms).map(room=>{
            const top=room.y<158;
            return <g key={room.label}>
              <rect x={room.x-(top?57:88)} y={top?8:188} width={top?114:176} height="120"
                fill={room===to?'#cef1ab':room===from?'#fcfcf8':'none'}/>
              <text textAnchor="middle" x={room.x} y={top?58:267} fontSize="18" fontWeight="600"
                fill={room===from||room===to?'#143a2c':'#50665a'}>{room.label}</text>
            </g>
          })}
          <path fill="none" stroke="#849a8d" strokeWidth="4" d="M8 8h344v300H8zM123 8v120M237 8v120M180 188v120M8 128h38m40 0h74m40 0h74m40 0h38M8 188h64m40 0h136m40 0h64"/>
          <path d={path} stroke="#adbbac" strokeWidth="2" fill="none"/>
          <path key={routine.label} className="route-line" d={path} stroke="#16684a" strokeWidth="5" strokeLinejoin="round" fill="none" pathLength="1"/>
          <g fill="#16684a"><circle cx={from.x} cy={from.y} r="7"/><circle cx={to.x} cy={to.y} r="7"/></g>
        </svg>
      </div>
      <figcaption aria-live="polite">{route?`${item}: ${from.label.toLowerCase()} to ${to.label.toLowerCase()}`:
        <><span>1X NEO</span><span>Figure 03</span><span>Tesla Optimus</span></>}</figcaption>
    </figure>
    <p className="concept-note"><span className="wide-copy">Today, Tara can start or dock compatible robot vacuums. It</span><span className="phone-only">Tara</span> doesn’t connect to these humanoids yet.</p>
  </section>
}

const included = [
  [BellRing,'Video doorbell'], [Thermometer,'Smart thermostat'], [DoorOpen,'Door sensors'],
  [AppWindow,'Window sensors'], [ScanLine,'Presence sensors'], [Lightbulb,'Smart lights'],
  [Server,'Local server'], [Smartphone,'Phone app']
] as const;
const agents = [
  [Activity,'Health checks','Flags low batteries and failed routines.'],
  [Radio,'Connection monitoring','Spots devices that go offline.'],
  [Mic,'Voice automations','Drafts routines from your voice requests.'],
  [Cpu,'Local AI','Finds patterns on your home server.'],
  [ScanEye,'Room awareness','Checks presence, time and door status.'],
  [Wrench,'Routine maintenance','Checks that automations still work.']
] as const;
const packages = [
  {key:'ai', title:'AI Kit', price:'$4,999', icon:Server, photo:products+'tara-local-pc-hub-server-480.webp',
    items:['All the devices above, configured for your home','Local server with 16 GB RAM and 256 GB storage','Room labels and a setup plan','Tara AI agents and voice routines']},
  {key:'camera', title:'AI + Camera Kit', price:'$9,999', icon:Camera, photo:photography+'outside-640.webp',
    items:['Everything in the AI Kit','Exterior cameras planned for your property','Named coverage zones for entrances and yard','Local recording and retention plan']}
];
function Pricing(){
  const features=(items:string[])=><ul>{items.map(t=><li key={t}><Check/>{t}</li>)}</ul>;
  return <section id="pricing" className="home-band pricing">
    <div className="home-heading"><div><span className="home-label">Kits & pricing</span><h2>Two kits. <em>One price each.</em></h2></div>
      <p>No monthly fee for core routines.</p></div>
    <div className="kit-contents" id="devices">
      <h3>Included in both kits</h3>
      <ul>{included.map(([Icon,label])=><li key={label}><Icon aria-hidden="true"/>{label}</li>)}</ul>
    </div>
    <div className="kit-options">
    {packages.map(({key,title,price,icon:Icon,items,photo})=><article key={key} id={key==='camera'?'camera-kit':'kit'}>
      <img className="phone-only" src={photo} width="480" height="360" loading="lazy" alt=""/>
      <Icon size={30}/><h3>{title}</h3>
      <div className="cost">{price} <span>USD</span></div>
      {features(items)}
      <a className={'home-cta '+(key==='camera'?'lime':'')} href={'/configurator/?kit='+key} aria-label={'Plan my '+title}>
        <span className="wide-copy">Plan my {title}</span><span className="phone-only">Plan kit</span><ArrowRight/>
      </a>
    </article>)}</div>
    <details className="phone-only kit-more kit-specs">
      <summary>Compare kit details <Plus/></summary>
      {packages.map(({key,title,items})=><div key={key}><strong>{title}</strong>{features(items)}</div>)}
    </details>
    <p className="fine"><span className="wide-copy">We confirm quantities and compatibility before you order. Extra equipment and professional installation are quoted separately.</span><span className="phone-only">Installation and extra devices cost more.</span> <a href="/camera-kit/">Explore camera coverage</a></p>
    <section className="kit-agents" id="agents" aria-labelledby="agents-title">
      <h3 id="agents-title">Tara AI agents</h3>
      <ul>{agents.map(([Icon,title,detail])=><li key={title}>
        <Icon aria-hidden="true"/><div><strong>{title}</strong><span className="wide-copy">{detail}</span></div>
      </li>)}</ul>
    </section>
    <details id="layer" className="kit-more">
      <summary>How the devices work together <Plus/></summary>
      <p>Your <a href="/local-smart-home-hub/">local server</a> runs routines for <a href="/presence-detection-smart-home/">lights and climate</a>. In the app, you can check <a href="/door-window-sensors/">doors and windows</a> and see who rang your <a href="/smart-doorbell-kit/">video doorbell</a>.</p>
      <p><strong>Learning your habits.</strong> Say you usually switch on the entry lights when you get home after dark. Tara’s AI agents use the time, door activity and room presence to spot the pattern and draft a routine.</p>
      <p><strong>Keeping up with changes.</strong> You can also say, “Tara, leave the entry lights on for two minutes.” Tara drafts the change and asks for your approval before it starts or updates a routine.</p>
      <p><strong>Checking that it works.</strong> The agents monitor connections, batteries and routine failures. If the door sensor goes offline, <a href="/tara-assistant/">Tara Assistant</a> can flag it before you’re left in the dark.</p>
    </details>
  </section>
}
const faq=[
 ['Do I need a subscription?', 'There’s no required monthly fee for core Tara routines. Third-party services such as music streaming may require their own subscriptions.'],
 ['What works when the internet is down?', 'Your server and compatible local devices can run local routines while your home network and power are available. Remote access, internet notifications, and cloud services may be unavailable.'],
 ['Can I keep devices I already own?', 'Yes, when compatible. Share model numbers during the review so we can tell you which devices can stay and what needs an adapter or replacement.'],
 ['Who installs my kit?', 'The standard package is a labeled self-install kit. You mount and power the devices using the setup plan. Work involving electrical wiring, HVAC, or difficult camera cabling may require a qualified installer.'],
 ['What happens after I send my plan?', 'We review the home layout, device quantities, and compatibility with you before you order. Submitting the plan does not charge you or place an order.']
];
export function LandingPageReimagined(){
  const [screen,select]=useState(0);
  return <main id="tara-content">
    <HomeWalk showScreen={select}><WatchDemo/></HomeWalk>
    <Routine/>
    <AppTour selected={screen} select={select}/>
    <Comparison/>
    <Compatibility/>
    <FutureHome/>
    <Pricing/>
    <section className="home-band handoff" id="emotion">
      <div><span className="home-label">From plan to setup</span><h2>Ready for <em>your home.</em></h2></div>
      <ol>{([
        [PanelsTopLeft,'Plan your rooms','/configurator/'],
        [PackageOpen,'Review your kit','/guides/'],
        [Smartphone,'Set up and test','/setup/']
      ] as const).map(([Icon,label,href],index)=><li key={label}><a href={href}>
        <span className="step-symbol"><Icon/><span>{index+1}</span></span>
        <h3>{label} <ArrowUpRight/></h3>
      </a></li>)}</ol>
    </section>
    <section id="faq" className="home-band common">
      <div><span className="home-label">Before you order</span><h2>Common questions</h2><a href="mailto:hello@tarahome.ai" className="line-link">Ask Tara Home <ArrowUpRight/></a></div>
      <div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div>
    </section>
    <section id="about" className="home-band close-home">
      <img loading="lazy" src={photography+'stove-1800.webp'} srcSet={photography+'stove-900.webp 900w, '+photography+'stove-1800.webp 1800w'} sizes="100vw" alt="A living room with a wood stove and large windows"/>
      <div id="cta"><span className="home-label">Based in Spokane, Washington</span><h2>Start with <em>your home.</em></h2>
      <div className="home-actions"><a className="home-cta lime" href="/configurator/">Plan my home <ArrowRight/></a><a className="line-link" href="/spokane-smart-home/">Spokane planning <ArrowUpRight/></a></div></div>
    </section>
  </main>
}
