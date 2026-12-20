import {useEffect, useRef, useState} from 'react';
import {deviceViews, EnergyPanel, ScenePanel, SecurityPanel, useHousehold, type Household} from './DeviceTour';
import {
  ArrowLeft, ArrowRight, BellRing, Check, CheckCircle2, ChefHat, ChevronDown, Circle, House,
  Lightbulb, ListChecks, Luggage, Maximize2, Minus, Moon, Music2, Pause, Play,
  Plus, RotateCcw, ShoppingCart, SkipBack, SkipForward, Speaker, Sun,
  ThermometerSun, Trash2, Volume2, VolumeX, X
} from 'lucide-react';

const views = [
  {icon:House, label:'Home', title:'Home dashboard', file:'overview', width:780, height:2004,
    alt:'Home dashboard with indoor temperature, a shared shopping list and a chat with Tara'},
  {icon:ListChecks, label:'Tara Life', title:'Tara Life', file:'life', width:788, height:1704,
    alt:'Tara Life with reminders, trip packing lists, routes, recipes and a household budget'},
  {icon:Music2, label:'Music', title:'Music Assistant', file:'rooms', width:788, height:1752,
    alt:'Music Assistant with living room and kitchen speakers selected in Play together'}
];
const initialItems=['Lemons','Fresh basil','Pasta'];
const meals=[
  {name:'Lemon basil pasta',items:['Lemons','Fresh basil','Pasta','Parmesan','Garlic']},
  {name:'Avocado toast',items:['Bread','Avocados','Eggs','Lemons']},
  {name:'Tomato soup',items:['Tomatoes','Garlic','Stock','Cream']}
];
type Item={name:string;done:boolean};
const entry=(name:string):Item=>({name,done:false});
function missing(items:Item[],names:string[]){
  return names.filter(name=>!items.some(item=>item.name.toLowerCase()===name.toLowerCase()));
}

function Checklist({name,items,update}:{name:string;items:Item[];update:(items:Item[])=>void}){
  const [draft,setDraft]=useState('');
  const text=draft.trim();
  const exists=text&&!missing(items,[text]).length;
  return <div className="demo-checks">
    <form onSubmit={event=>{
      event.preventDefault();
      if(!text||exists)return;
      update([entry(text),...items]);setDraft('');
    }}>
      <input value={draft} onChange={e=>setDraft(e.target.value)} aria-label={'New '+name}
        autoComplete="off" maxLength={60} placeholder={'Add '+name}/>
      <button type="submit" disabled={!text||!!exists} aria-label={'Add '+name} title={'Add '+name}><Plus/></button>
    </form>
    {exists&&<small role="status">Already on the list</small>}
    <ul aria-label={name+' list'} tabIndex={-1}>
      {items.map(item=><li key={item.name}>
        <button type="button" role="checkbox" aria-checked={item.done}
          onClick={()=>update(items.map(i=>i===item?{...i,done:!i.done}:i))}>
          {item.done?<CheckCircle2/>:<Circle/>}<span>{item.name}</span>
        </button>
        <button type="button" title="Remove" aria-label={'Remove '+item.name}
          onClick={()=>update(items.filter(i=>i!==item))}><Trash2/></button>
      </li>)}
    </ul>
    {!items.length&&<small>Nothing on the list</small>}
  </div>
}

type Groceries={items:Item[];update:(items:Item[])=>void};
function HomePanel({items,update,house}:Groceries&{house:Household}){
  const {level,dim,temp,setTemp,lastOn}=house;
  return <>
    <div className="demo-cover demo-room">
      <img src="/assets/images/real/evening-off-1800.webp" loading="lazy" alt=""/>
      <img src="/assets/images/real/evening-1800.webp" loading="lazy" alt="" style={{opacity:level/100}}/>
      <span>Good evening</span><strong>Living room</strong>
    </div>
    <div className="demo-line">
      <Lightbulb/><b>Lights</b><output>{level?level+'%':'Off'}</output>
      <button type="button" role="switch" className="demo-switch" aria-label="Living room lights" aria-checked={level>0}
        onClick={()=>dim(level?0:lastOn)}><span/></button>
    </div>
    <input aria-label="Brightness" type="range" value={level} onChange={e=>dim(+e.target.value)} min="0" max="100"/>
    <div className="demo-modes">
      <button type="button" aria-pressed={level===25} onClick={()=>dim(25)}><Moon/>Dim</button>
      <button type="button" aria-pressed={level===100} onClick={()=>dim(100)}><Sun/>Bright</button>
      <button type="button" aria-pressed={!level&&temp===69&&!house.tv&&!house.blinds} onClick={house.goodNight}>Good night</button>
    </div>
    <div className="demo-line demo-temp">
      <ThermometerSun/><b>Climate</b>
      <button type="button" aria-label="Lower temperature" title="Cooler" disabled={temp<=60} onClick={()=>setTemp(temp-1)}><Minus/></button>
      <output>{temp}°F</output>
      <button type="button" aria-label="Raise temperature" title="Warmer" disabled={temp>=85} onClick={()=>setTemp(temp+1)}><Plus/></button>
    </div>
    <div className="demo-line"><ShoppingCart/><b>Shopping list</b><output aria-live="polite">{items.filter(i=>!i.done).length}</output></div>
    <Checklist name="item" items={items} update={update}/>
  </>
}

function LifePanel({items,update,openList}:Groceries&{openList:()=>void}){
  const [recipe,setRecipe]=useState(0);
  const [packing,setPacking]=useState(false);
  const [reminders,setReminders]=useState(()=>['Pick up groceries','Water the plants'].map(entry));
  const [trip,setTrip]=useState(()=>['Charger','Sunglasses','Toiletries'].map(entry));
  const meal=meals[recipe];
  const needed=missing(items,meal.items);
  return <>
    <div className="demo-cover demo-life">
      <img src="/assets/images/real/morning-900.webp" loading="lazy" alt=""/>
      <span>Household</span><strong>Today</strong>
    </div>
    <div className="demo-line"><ChefHat/><b>Meal plan</b>
      <button type="button" aria-label="Previous recipe" title="Previous recipe" onClick={()=>setRecipe((recipe+meals.length-1)%meals.length)}><ArrowLeft/></button>
      <button type="button" aria-label="Next recipe" title="Next recipe" onClick={()=>setRecipe((recipe+1)%meals.length)}><ArrowRight/></button>
    </div>
    <strong className="meal-title">{meal.name}</strong>
    <div className="meal-items">{meal.items.join(', ')}</div>
    {needed.length?<button className="demo-action" type="button"
      onClick={()=>update([...needed.map(entry),...items])}><ShoppingCart/>Add {needed.length} to shopping list</button>:
      <button className="demo-action" type="button" onClick={openList}><Check/>View shopping list <ArrowRight/></button>}
    <div className="demo-modes">
      <button type="button" aria-pressed={!packing} onClick={()=>setPacking(false)}><BellRing/>Reminders</button>
      <button type="button" aria-pressed={packing} onClick={()=>setPacking(true)}><Luggage/>Packing</button>
    </div>
    {packing?<Checklist key="trip" name="packing item" items={trip} update={setTrip}/>:
      <Checklist key="tasks" name="reminder" items={reminders} update={setReminders}/>}
  </>
}

const tracks=[
  {title:'Front porch',file:'porch',cover:'arrival-640'},
  {title:'Evening glow',file:'evening',cover:'evening-640'},
  {title:'First light',file:'morning',cover:'morning-900'}
];
const speakers=['Living room','Kitchen','Bedroom'];

function MusicPanel({selected}:{selected:number}){
  const ref=useRef<HTMLAudioElement>(null);
  const [track,setTrack]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [time,setTime]=useState(0);
  const [volume,setVolume]=useState(35);
  const [muted,setMuted]=useState(false);
  const [error,setError]=useState(false);
  const [rooms,setRooms]=useState(speakers.slice(0,2));
  const song=tracks[track];
  useEffect(()=>{
    const player=ref.current!;
    const stop=()=>player.pause();
    const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()});
    observer.observe(player.parentElement!);
    function suspend(){if(document.hidden||document.querySelector('dialog[open]'))stop()}
    document.addEventListener('visibilitychange',suspend);
    document.addEventListener('toggle',suspend,true);
    return ()=>{
      observer.disconnect();stop();
      document.removeEventListener('visibilitychange',suspend);
      document.removeEventListener('toggle',suspend,true);
    };
  },[]);
  useEffect(()=>{
    if(selected>=views.length||selected!==2&&matchMedia('(max-width:960px)').matches)ref.current?.pause();
  },[selected]);
  function start(index:number){
    const player=ref.current!;
    setError(false);
    if(index!==track||!player.hasAttribute('src')){
      player.src='/assets/audio/'+tracks[index].file+'.mp3';
      setTime(0);setTrack(index);
    }
    player.volume=volume/100;
    player.play().catch(err=>{if(err.name!=='AbortError')setError(true)});
  }
  function skip(by:number){
    const next=(track+by+tracks.length)%tracks.length;
    if(playing)start(next);
    else {ref.current!.removeAttribute('src');setTime(0);setTrack(next);setError(false)}
  }
  return <>
    <audio ref={ref} preload="none" muted={muted} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
      onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onEnded={()=>{setPlaying(false);setTime(0)}}/>
    <div className="demo-cover demo-song">
      <img loading="lazy" alt="" src={'/assets/images/real/'+song.cover+'.webp'}/>
      <span>{playing?'Now playing':'Tara Home sessions'}</span>
      <strong>{song.title}</strong>
    </div>
    <div className="demo-transport">
      <button type="button" title="Previous track" aria-label="Previous track" onClick={()=>skip(-1)}><SkipBack/></button>
      <button type="button" className="demo-play" title={playing?'Pause':'Play preview'} aria-label={playing?'Pause music':'Play music preview'}
        onClick={()=>playing?ref.current!.pause():start(track)}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
      <button type="button" title="Next track" aria-label="Next track" onClick={()=>skip(1)}><SkipForward/></button>
    </div>
    <progress aria-label="Track position" value={time} max={16}/>
    {error&&<small role="alert">Preview unavailable. Try another track.</small>}
    <div className="demo-line volume">
      <button type="button" title={muted?'Unmute':'Mute'} aria-label={muted?'Unmute':'Mute'} onClick={()=>setMuted(!muted)}>
        {muted||volume===0?<VolumeX/>:<Volume2/>}
      </button>
      <input aria-label="Music volume" type="range" value={volume} min={0} max={100}
        onChange={e=>{setVolume(+e.target.value);ref.current!.volume=+e.target.value/100;setMuted(false)}}/>
      <output>{muted?0:volume}%</output>
    </div>
    <div className="demo-line"><Speaker/><b>Play together</b><output aria-live="polite">{rooms.length} {rooms.length===1?'room':'rooms'}</output></div>
    {speakers.map(s=>{
      const included=rooms.includes(s);
      return <button type="button" key={s} className="demo-speaker" role="checkbox" aria-checked={included}
        disabled={included&&rooms.length===1}
        onClick={()=>setRooms(included?rooms.filter(r=>r!==s):[...rooms,s])}>
        {included?<CheckCircle2/>:<Circle/>}{s}
        {included&&playing&&<span aria-hidden="true" className="demo-bars"><i/><i/><i/></span>}
      </button>
    })}
    <small>Preview audio on this device only.</small>
  </>
}

type Selection={selected:number;select:(index:number)=>void};
const allViews=[...views,...deviceViews];
function Screens({selected,select}:Selection){
  const [items,update]=useState(()=>initialItems.map(entry));
  const house=useHousehold();
  const devices=selected>=views.length;
  const viewer=useRef<HTMLDialogElement>(null);
  const current=views[selected]??views[0];
  const home=useRef<HTMLDivElement>(null);
  function openList(){
    select(0);
    requestAnimationFrame(()=>{
      const panel=home.current;
      if(!panel)return;
      const list=panel.querySelector('.demo-checks')!;
      if(panel.scrollHeight>panel.clientHeight){
        panel.scrollTop+=list.getBoundingClientRect().top-panel.getBoundingClientRect().top-48;
      }else{
        list.scrollIntoView({block:'nearest'});
      }
      list.querySelector('ul')?.focus({preventScroll:true});
    });
  }
  return <>
    <div className="demo-nav" role="group" aria-label="Demo sections">
      <button type="button" aria-pressed={!devices} onClick={()=>select(0)}>Daily life</button>
      <button type="button" aria-pressed={devices} onClick={()=>select(3)}>Devices &amp; scenes</button>
      <svg className="try-sketch" aria-hidden="true" viewBox="0 0 172 55" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <g transform="rotate(-7 110 28)">
          <path d="M58 9 Q74 6 87 7 M73 8 Q69 21 67 34 M77 34 L81 18 L80 25 Q87 14 90 19 M94 18 Q88 46 105 18 Q100 49 90 44 Q84 39 104 29"/>
          <path d="M118 20 L115 34 Q130 8 125 33 Q139 9 135 31 Q135 39 142 30 M143 28 Q158 25 152 19 Q147 15 143 27 Q140 43 158 29 M165 6 L161 24 M160 32 L160 33"/>
        </g>
        <path d="M58 27 Q39 50 6 31 M22 27 L5 31 L16 44"/>
      </svg>
    </div>
    <div className="view-picks" role="group" aria-label="App screens">
      {allViews.map(({label,icon:Icon,file},i)=>(i>=views.length)===devices&&<button type="button" key={file} aria-pressed={selected===i}
        aria-controls={'view-'+file} onClick={()=>select(i)}><Icon size={19}/>{label}</button>)}
    </div>
    <div className="app-views" data-analytics-private="">
      <svg className="app-sketch" role="img" aria-label="Interactive app" viewBox="0 0 306 84"
        fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <g transform="rotate(-4 116 34)">
          <path d="M9 11 Q19 9 30 10 M20 11 Q15 27 12 43 M4 45 L22 42
            M31 25 L26 43 Q47 10 41 38 Q39 46 49 38
            M61 10 Q40 60 65 37 M46 23 Q56 21 72 21
            M66 35 Q83 29 77 23 Q70 19 66 34 Q63 51 83 37
            M87 24 L82 43 Q90 21 100 23
            M116 26 C109 14 92 46 103 43 Q109 42 116 26 Q109 53 124 37
            M138 26 C138 13 117 34 125 42 Q130 46 142 36
            M155 10 Q132 62 159 36 M140 23 L165 21
            M164 25 Q155 54 170 37 M168 14 L168 12
            M173 24 Q170 59 186 26 Q188 20 185 23 Q184 32 194 28
            M193 35 Q210 29 204 23 Q197 19 193 34 Q190 51 209 37"/>
          <path d="M236 26 C229 15 212 46 223 43 Q228 42 236 26 Q229 53 244 37
            M248 24 L239 59 M246 34 C266 3 264 48 246 42 L264 38
            M269 24 L260 59 M267 34 C287 3 284 48 267 42 Q277 45 286 36"/>
        </g>
        <path d="M290 29 Q311 48 286 77 M284 59 L285 78 L303 68"/>
      </svg>
      {views.map(({file,title,width,height,alt,icon:Icon},i)=><article key={file} id={'view-'+file}
        hidden={devices} aria-label={title} className={selected===i?'selected':''}>
        <div className="demo-phone">
          <div className="demo-top">
            <Icon/><h3>{title}</h3>
            <button className="phone-view" type="button" aria-label={'Enlarge '+title} title="View original screenshot"
              aria-haspopup="dialog" onClick={()=>{select(i);viewer.current!.showModal();viewer.current!.scrollTop=0}}>
              <Maximize2/>
            </button>
          </div>
          <div className="demo-panel" ref={i===0?home:undefined}>
            {i===0?<HomePanel items={items} update={update} house={house}/>:i===1?<LifePanel items={items} update={update} openList={openList}/>:<MusicPanel selected={selected}/>}
          </div>
        </div>
        <a className="demo-static" href={'/assets/images/tour/'+file+'.png'}>
          <img loading="lazy" src={'/assets/images/tour/'+file+'.png'} alt={alt} width={width} height={height}/>
        </a>
      </article>)}
      {deviceViews.map(({file,title,icon:Icon},i)=><article key={file} id={'view-'+file}
        hidden={!devices} aria-label={title} className={selected===views.length+i?'selected':''}>
        <div className="demo-phone">
          <div className="demo-top"><Icon/><h3>{title}</h3></div>
          <div className="demo-panel">
            {i===0?<ScenePanel house={house}/>:i===1?<EnergyPanel/>:<SecurityPanel/>}
          </div>
        </div>
      </article>)}
    </div>
    {devices&&<p className="demo-extras">Sample home with optional devices. Compatibility depends on the model.</p>}
    <dialog ref={viewer} className="screen-zoom" aria-labelledby="view-title"
      onClick={e=>{if(e.target===e.currentTarget)viewer.current!.close()}}>
      <div className="film-bar"><strong id="view-title">{current.title}</strong>
        <button type="button" aria-label="Close screenshot" title="Close screenshot" onClick={()=>viewer.current!.close()}><X/></button>
      </div>
      <img src={'/assets/images/tour/'+current.file+'.png'} loading="lazy" alt={current.alt} width={current.width} height={current.height}/>
    </dialog>
  </>
}

export function AppTour(props:Selection){
  const [version,reset]=useState(0);
  return <section className="home-band app-tour" id="tour" aria-labelledby="tour-title">
    <div className="home-heading">
      <div><span className="home-label">Inside the app</span><h2 id="tour-title">One app. <em>Every room.</em></h2></div>
      <div className="demo-reset">
        <span>Sample household</span>
        <label className="demo-picker">
          Explore screens <ChevronDown size={19}/>
          <select aria-label="Explore screens" value={allViews[props.selected].file}
            onChange={e=>props.select(e.currentTarget.selectedIndex)}>
            {allViews.map(({file,title})=><option value={file} key={file}>{title}</option>)}
          </select>
        </label>
        <button type="button" aria-label="Reset demo" onClick={()=>{props.select(0);reset(version+1)}}>
          <RotateCcw size={17}/>Reset<span>demo</span>
        </button>
      </div>
    </div>
    <Screens key={version} {...props}/>
  </section>
}
