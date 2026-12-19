import {useEffect, useRef, useState} from 'react';
import {
  AppWindow, BatteryCharging, BatteryLow, BellRing, Blinds, Bot, Cctv, Check,
  Clapperboard, CloudSun, DoorOpen, Droplets, House, Lightbulb, LockKeyhole, Moon,
  Pause, Play, ScanLine, ShieldCheck, Sprout, Sun, ThermometerSun, Tv, ArrowRight, ArrowLeft,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Power, Volume2, VolumeX, Minus, Plus, Map as MapIcon
} from 'lucide-react';

export const deviceViews = [
  {file:'scenes', label:'Scenes', title:'Scenes & comfort', icon:CloudSun},
  {file:'energy', label:'Energy', title:'Energy & robots', icon:BatteryCharging},
  {file:'security', label:'Security', title:'Doors & security', icon:ShieldCheck}
];
const scenes=[
  {name:'Morning',icon:Sun,level:100,temp:71,blinds:100,tv:false},
  {name:'Movie night',icon:Clapperboard,level:10,temp:70,blinds:0,tv:true},
  {name:'Away',icon:DoorOpen,level:0,temp:65,blinds:30,tv:false},
  {name:'Good night',icon:Moon,level:0,temp:69,blinds:0,tv:false}
];
export function useHousehold(){
  const [level,setLevel]=useState(75);
  const [temp,setTemp]=useState(70);
  const [lastOn,setLastOn]=useState(75);
  const [blinds,setBlinds]=useState(45);
  const [tv,setTv]=useState(false);
  const [occupied,setOccupied]=useState(true);
  function dim(n:number){
    setLevel(n);
    if(n>0)setLastOn(n);
  }
  function apply(scene:typeof scenes[number]){
    dim(scene.level);
    setTemp(scene.temp);
    setBlinds(scene.blinds);
    setTv(scene.tv);
    setOccupied(scene.name!=='Away');
  }
  return {level,dim,lastOn,temp,setTemp,tv,setTv,blinds,setBlinds,occupied,apply,goodNight:()=>apply(scenes[3])};
}
export type Household=ReturnType<typeof useHousehold>;

const channels=['Home tour','Garden','At the beach','Movie night'];
function TvRemote({house,back}:{house:Household;back:()=>void}){
  const [channel,tune]=useState(0);
  const [volume,setVolume]=useState(25);
  const [muted,mute]=useState(false);
  const [playing,play]=useState(false);
  const {tv,setTv}=house;
  const shift=(by:number)=>tune((channel+by+channels.length)%channels.length);
  const changeVolume=(by:number)=>{mute(false);setVolume(volume+by)};
  const toggle=()=>play(!playing);
  return <div className="tv-remote" onKeyDown={e=>{if(e.key==='Escape')back()}}>
    <div className="demo-line">
      <button type="button" onClick={back}><ArrowLeft/>Scenes</button>
      <button type="button" title="TV power" aria-label="TV power" aria-pressed={tv} onClick={()=>{setTv(!tv);play(false)}}><Power/></button>
    </div>
    <div className="tv-screen" aria-live="polite">
      <small>Living room TV</small>
      <strong>{tv?channels[channel]:'TV off'}</strong>
      <span>{tv?(playing?'Playing':'Paused')+' · '+(muted?'Muted':'Volume '+volume):'Standby'}</span>
    </div>
    <fieldset disabled={!tv} aria-label="TV remote controls">
      <div className="remote-pad">
        <button type="button" aria-label="Channel up" title="Channel up" onClick={()=>shift(1)}><ChevronUp/></button>
        <button type="button" aria-label="Previous channel" title="Previous channel" onClick={()=>shift(-1)}><ChevronLeft/></button>
        <button type="button" title="Play or pause" onClick={toggle}>OK</button>
        <button type="button" aria-label="Next channel" title="Next channel" onClick={()=>shift(1)}><ChevronRight/></button>
        <button type="button" aria-label="Channel down" title="Channel down" onClick={()=>shift(-1)}><ChevronDown/></button>
      </div>
      <div className="demo-modes">
        <button type="button" title="Volume down" aria-label="Volume down" disabled={!volume} onClick={()=>changeVolume(-5)}><Minus/></button>
        <button type="button" title={muted?'Unmute TV':'Mute TV'} aria-label={muted?'Unmute TV':'Mute TV'} onClick={()=>mute(!muted)}>{muted?<VolumeX/>:<Volume2/>}</button>
        <button type="button" title="Volume up" aria-label="Volume up" disabled={volume>=100} onClick={()=>changeVolume(5)}><Plus/></button>
        <button type="button" title={playing?'Pause TV':'Play TV'} aria-label={playing?'Pause TV':'Play TV'} onClick={toggle}>{playing?<Pause/>:<Play/>}</button>
      </div>
    </fieldset>
  </div>
}

export function ScenePanel({house}:{house:Household}){
  const {level,temp,blinds,setBlinds,tv,setTv,occupied}=house;
  const [humidity,setHumidity]=useState(45);
  const [remote,showRemote]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null);
  const controls=useRef<HTMLDivElement>(null);
  function switchPanel(open:boolean){
    showRemote(open);
    requestAnimationFrame(()=>{
      const target=open?controls.current?.querySelector('button'):trigger.current;
      target?.focus({preventScroll:true});
      target?.closest('.demo-panel')?.scrollTo(0,0);
    });
  }
  return <>
    <div hidden={remote}>
    <div className="demo-cover demo-room">
      <img src="/assets/images/real/evening-off-1800.webp" loading="lazy" alt=""/>
      <img src="/assets/images/real/evening-1800.webp" loading="lazy" alt="" style={{opacity:level/100}}/>
      <span>Living room</span>
      <strong><Lightbulb/>{level?level+'%':'Off'} <ThermometerSun/>{temp}°F</strong>
    </div>
    <div className="scene-grid" role="group" aria-label="Room scenes">
      {scenes.map(s=><button type="button" key={s.name} onClick={()=>house.apply(s)}
        aria-pressed={level===s.level&&temp===s.temp&&tv===s.tv&&blinds===s.blinds&&occupied===(s.name!=='Away')}>
        <s.icon/>{s.name}
      </button>)}
    </div>
    <div className="demo-line"><Droplets/><b>Humidity target</b><output>{humidity}%</output></div>
    <input aria-label="Humidity target" type="range" min="30" max="60" value={humidity} onChange={e=>setHumidity(+e.target.value)}/>
    <div className="demo-line"><Blinds/><b>Blinds</b><output>{blinds?blinds+'% open':'Closed'}</output></div>
    <input aria-label="Blinds" type="range" value={blinds} onChange={e=>setBlinds(+e.target.value)}/>
    <div className="demo-line sensor-line tv-line"><Tv/><b>Living room TV</b>
      <button ref={trigger} type="button" aria-label="Living room TV remote" onClick={()=>switchPanel(true)}>Remote <ArrowRight/></button>
      <button type="button" role="switch" className="demo-switch" aria-label="Living room TV" aria-checked={tv} onClick={()=>setTv(!tv)}><span/></button>
    </div>
    <div className="demo-line sensor-line"><ScanLine/><b>Presence</b><output>{occupied?'Home':'Away'}</output></div>
    </div>
    <div ref={controls} hidden={!remote}><TvRemote house={house} back={()=>switchPanel(false)}/></div>
  </>
}

type BotKind='vacuum'|'mower';
const robots={
  vacuum:{name:'Robot vacuum',path:'M24 153H144V132H24V110H144V88H24V65H144V88H191V63H274V84H190V117H274V144H190V88H144V153H24'},
  mower:{name:'Lawn mower',path:'M24 153H70V135H24V116H70V96H24V76H70V56H24V35H231V56H209V153H230V78H250V153H273V78H209V35H24V153'}
};
function useRobot(){
  const [working,run]=useState(false);
  const [progress,move]=useState(0);
  useEffect(()=>{
    if(!working)return;
    const start=performance.now()-progress*30000;
    const timer=window.setInterval(()=>{
      const fraction=(performance.now()-start)/30000;
      if(fraction>=1){run(false);move(0)}
      else move(fraction);
    },100);
    return ()=>clearInterval(timer);
  },[working]);
  function dock(){run(false);move(0)}
  return {working,progress,run,dock};
}
type RobotState=ReturnType<typeof useRobot>;
function RobotMap({kind,state,back}:{kind:BotKind;state:RobotState;back:()=>void}){
  const path=useRef<SVGPathElement>(null);
  const marker=useRef<SVGGElement>(null);
  const {progress,working}=state;
  const outside=kind==='mower';
  const {name,path:d}=robots[kind];
  useEffect(()=>{
    const track=path.current!;
    const point=track.getPointAtLength(progress*track.getTotalLength());
    marker.current!.setAttribute('transform','translate('+point.x+' '+point.y+')');
  },[progress,kind]);
  return <div className="robot-map">
    <div className="demo-line"><button type="button" onClick={back}><ArrowLeft/>Energy</button>
      <b>{outside?'Yard map':'Floor plan'}</b></div>
    <svg viewBox="0 0 300 180" role="img" aria-label={name+' sample route and position'}>
      {outside?<g>
        <rect width="300" height="180" fill="#c5dda7"/>
        <path d="M11 170V10H289V170Z" stroke="#80a267" strokeWidth="3" fill="none"/>
        <rect x="85" y="61" width="110" height="91" rx="3" fill="#75857c"/>
        <path d="M85 61L112 88H168L195 61M85 152L112 124H168L195 152M112 88V124M168 88V124" stroke="#4c645a" fill="none"/>
        <text x="140" y="111" fill="white">Home</text>
        <text x="139" y="26">Back lawn</text>
        <circle cx="263" cy="42" r="22" fill="#7ea46a"/><circle cx="258" cy="37" r="16" fill="#528054"/>
      </g>:<g>
        <rect width="300" height="180" fill="#e6e4d9"/>
        <path d="M9 171V9H291V171ZM166 9V72M166 104V171" fill="none" stroke="#8d9d91" strokeWidth="5"/>
        <rect x="27" y="22" width="117" height="27" rx="5" fill="#c4cebc"/>
        <rect x="189" y="22" width="88" height="27" rx="4" fill="#c4cebc"/>
        <text x="85" y="40">Living room</text><text x="233" y="40">Kitchen</text>
      </g>}
      <path d={d} stroke="#618171" fill="none" strokeDasharray="3 4" strokeWidth="1.5"/>
      <path d={d} ref={path} stroke="#18725c" fill="none" strokeWidth="3" pathLength="1" strokeDasharray="1" strokeDashoffset={1-progress}/>
      <rect x="10" y="143" width="12" height="20" rx="2" fill="#164a40"/>
      <g ref={marker} transform="translate(24 153)" className="robot-marker">
        <circle r="9" fill="#1459aa" stroke="#fff" strokeWidth="2.5"/><circle r="2" fill="#fff"/>
      </g>
    </svg>
    <div className="map-key"><span>{name}</span><span>{!working&&!progress?'At dock':Math.floor(progress*100)+'% complete'}</span></div>
  </div>
}
function Robot({kind,state,selected,show}:{kind:BotKind;state:RobotState;selected:boolean;show:()=>void}){
  const {working,progress,run,dock}=state;
  const outdoor=kind==='mower';
  const {name}=robots[kind];
  const status=working?(outdoor?'Mowing':'Cleaning'):progress?'Paused':'Docked';
  return <div className="robot-row" role="group" aria-label={name}>
    <div className="demo-line">{outdoor?<Sprout/>:<Bot/>}<b>{name}</b><output aria-live="polite">{status}</output></div>
    <div className="demo-modes">
      <button type="button" onClick={()=>{show();run(!working)}}>
        {working?<Pause/>:<Play/>}{working?'Pause':progress?'Resume':'Start'}
      </button>
      <button type="button" disabled={!working&&!progress} onClick={()=>{show();dock()}}><House/>Dock</button>
      <button type="button" aria-pressed={selected} onClick={show}><MapIcon/>Map</button>
    </div>
  </div>
}

const energy=[
  {label:'Morning',icon:CloudSun,solar:1.8,usage:1.2,battery:42},
  {label:'Noon',icon:Sun,solar:5.6,usage:2.4,battery:78},
  {label:'Night',icon:Moon,solar:0,usage:1.5,battery:61}
];
export function EnergyPanel(){
  const [period,choose]=useState(1);
  const [map,showMap]=useState<BotKind|null>(null);
  const vacuum=useRobot(), mower=useRobot();
  const {solar,usage,battery,icon:TimeIcon}=energy[period];
  const delta=solar-usage;
  return <>
    <div hidden={!!map} className="energy-data">
    <div className="demo-cover solar-cover" aria-live="polite">
      {/* One request for the same framing at all three times of day. */}
      <img src="/assets/generated/solar-times.webp" width="800" height="1350" loading="lazy" alt=""
        style={{transform:'translateY('+(-100*(period+.5)/energy.length)+'%)'}}/>
      <span>Solar production</span><strong><TimeIcon/>{solar.toFixed(1)} kW</strong>
    </div>
    <div className="demo-modes" role="group" aria-label="Sample time of day">
      {energy.map(({label,icon:Icon},i)=><button type="button" key={label} aria-pressed={period===i} onClick={()=>choose(i)}><Icon/>{label}</button>)}
    </div>
    <div className="demo-line"><House/><b>Home use</b><output>{usage.toFixed(1)} kW</output></div>
    <div className="demo-line"><BatteryCharging/><b>Battery</b><output>{battery}%</output></div>
    <div className="battery-fill"><i style={{width:battery+'%'}}/></div>
    <small>{delta>0?'Solar to battery':'Battery to home'} · {Math.abs(delta).toFixed(1)} kW</small>
    </div>
    {map&&<RobotMap kind={map} state={map==='vacuum'?vacuum:mower} back={()=>showMap(null)}/>}
    <Robot kind="vacuum" state={vacuum} selected={map==='vacuum'} show={()=>showMap('vacuum')}/>
    <Robot kind="mower" state={mower} selected={map==='mower'} show={()=>showMap('mower')}/>
  </>
}

export function SecurityPanel(){
  const [ring,showVisitor]=useState(false);
  const [locked,lock]=useState(true);
  const [door,openDoor]=useState(false);
  const [windowOpen,openWindow]=useState(false);
  const [alert,showAlert]=useState(true);
  return <>
    <div className="demo-cover camera-cover">
      <img src={'/assets/images/real/'+(ring?'door':'outside')+'-640.webp'} loading="lazy" alt=""/>
      <span>Doorbell preview</span><strong>{ring?'Someone rang':'Front porch'}</strong>
    </div>
    <button type="button" className="demo-action" onClick={()=>showVisitor(!ring)}>
      {ring?<Cctv/>:<BellRing/>}{ring?'Back to porch':'Ring doorbell'}
    </button>
    <div className="demo-line sensor-line"><LockKeyhole/><b>Front lock</b>
      <button type="button" aria-label="Lock front door" disabled={door} aria-pressed={locked} onClick={()=>lock(!locked)}>
        {door?'Door open':locked?'Locked':'Unlocked'}
      </button>
    </div>
    <div className="demo-line sensor-line"><DoorOpen/><b>Front door</b>
      <button type="button" aria-label="Open front door" aria-pressed={door} onClick={()=>{if(!door)lock(false);openDoor(!door)}}>{door?'Open':'Closed'}</button>
    </div>
    <div className="demo-line sensor-line"><AppWindow/><b>Kitchen window</b>
      <button type="button" aria-label="Open kitchen window" aria-pressed={windowOpen} onClick={()=>openWindow(!windowOpen)}>{windowOpen?'Open':'Closed'}</button>
    </div>
    <div className="demo-line" role="status"><ShieldCheck/>{door||windowOpen?
      ((door&&windowOpen)?'2 sensors open':door?'Front door open':'Kitchen window open'):locked?'All closed and locked':'Front door unlocked'}</div>
    <div className="procare" role="status">
      {alert?<><BatteryLow/><div><b>ProCare</b><span>Front sensor battery: 9%</span></div>
        <button type="button" aria-label="Acknowledge battery alert" title="Acknowledge" onClick={()=>showAlert(false)}><Check/></button></>:
      <><Check/>Battery alert acknowledged</>}
    </div>
  </>
}
