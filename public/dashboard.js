(() => {
  const root = document.getElementById('dashboard');
  if (!root) return;
  root.innerHTML = `<div class="cluster-top"><div class="cluster-brand"><span class="glyph">◈</span> RSI <b>/</b> VEHICLE SYSTEMS</div><div class="stage-actions"><div class="live-pill"><i></i><span id="sourceLabel">Connecting</span></div><button id="fullscreen" class="fullscreen">⛶ Full screen</button></div></div>
    <div class="instrument-stage"><svg id="cluster" viewBox="0 0 1000 390" role="img" aria-label="Vehicle instrument cluster"></svg></div>
    <div class="cluster-bottom"><div><small>VEHICLE</small><strong id="vehicleName">—</strong></div><div><small>HEADING</small><strong id="heading">—</strong></div><div><small>AMBIENT</small><strong id="temperature">—</strong></div><div><small>LOCAL TIME</small><strong id="clock">—</strong></div></div>`;
  const svg = document.getElementById('cluster');
  const el = id => document.getElementById(id);
  el('fullscreen').addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { el('fullscreen').textContent='Full screen unavailable'; }
  });
  document.addEventListener('fullscreenchange',()=>{ el('fullscreen').textContent=document.fullscreenElement?'Exit full screen':'⛶ Full screen'; });
  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, parent = svg) => {
    const node = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.appendChild(node); return node;
  };
  const txt = (x,y,value,cls,parent = svg) => {
    const n = make('text', { x,y, class:cls, 'text-anchor':'middle' }, parent);
    n.textContent = value; return n;
  };
  const point = (cx,cy,r,a) => [cx+r*Math.cos(a*Math.PI/180), cy+r*Math.sin(a*Math.PI/180)];
  function arc(cx,cy,r,start,end) {
    const a=point(cx,cy,r,start), b=point(cx,cy,r,end);
    return `M ${a[0]} ${a[1]} A ${r} ${r} 0 ${end-start>180?1:0} 1 ${b[0]} ${b[1]}`;
  }
  const icons = {
    lights:'M 4 7 Q 12 3 16 7 L 16 17 Q 12 21 4 17 Z M 19 7 L 24 5 M 19 12 L 24 12 M 19 17 L 24 19',
    power:'M 14 2 L 5 15 L 12 15 L 10 24 L 21 10 L 14 10 Z',
    engine:'M 3 9 L 7 9 L 9 6 L 17 6 L 20 9 L 24 9 L 24 18 L 20 18 L 17 21 L 8 21 L 5 17 L 3 17 Z M 10 3 L 16 3 M 13 3 L 13 6',
    cooling:'M 13 12 C 4 3 3 12 10 13 C 1 18 9 24 13 16 C 17 25 24 18 16 13 C 24 8 18 2 13 12 Z',
    proximity:'M 5 20 Q 12 12 19 20 M 3 15 Q 12 4 22 15 M 12 23 L 12 24',
    sensors:'M 4 20 L 12 12 M 4 12 Q 4 21 13 21 M 9 8 Q 10 17 19 17 M 14 4 Q 16 12 23 12',
    thrusters:'M 7 3 L 19 3 L 17 12 L 9 12 Z M 9 16 L 6 22 M 13 16 L 13 24 M 17 16 L 20 22'
  };
  const names = ['lights','power','engine','cooling','proximity','sensors','thrusters'];
  let settings = {maxSpeed:200, unit:'km/h', rawUnit:'m/s', warningSpeed:0, showFuel:true, mode:'demo'};
  let lastFrame, key = '', refs = {};
  function base(cx,cy,r) {
    make('circle',{cx,cy,r:r+5,class:'dial-shadow'});
    make('circle',{cx,cy,r,class:'dial-face'});
    make('circle',{cx,cy,r:r-6,class:'dial-edge'});
  }
  function small(cx,cy,title,id) {
    const r=72; base(cx,cy,r);
    make('path',{d:arc(cx,cy,57,135,405),class:'small-track'});
    refs[id+'Arc'] = make('path',{d:arc(cx,cy,57,135,136),class:'small-fill'});
    txt(cx,cy-16,title,'dial-label');
    refs[id] = txt(cx,cy+13,'—','small-value');
    txt(cx-32,cy+42,'E','end-label'); txt(cx+32,cy+42,'F','end-label');
  }
  function build() {
    svg.replaceChildren(); refs = {};
    const defs=make('defs',{});
    const grad=make('radialGradient',{id:'faceGradient'},defs);
    make('stop',{offset:'0%','stop-color':'#14232e'},grad);
    make('stop',{offset:'100%','stop-color':'#0a141e'},grad);
    if (settings.showFuel) small(94,205,'H₂ FUEL','hydrogen');
    const sx=settings.showFuel?338:310, hx=settings.showFuel?662:690, cy=193, r=143;
    base(sx,cy,r);
    make('path',{d:arc(sx,cy,130,135,405),class:'scale-track'});
    const count=50;
    for(let i=0;i<=count;i++) {
      const a=135+270*i/count, major=i%10===0, mid=i%5===0;
      const p=point(sx,cy,126,a), q=point(sx,cy,126-(major?15:mid?10:5),a);
      make('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],class:major?'tick-major':'tick'});
      if(major) {
        const n=point(sx,cy,101,a);
        txt(n[0],n[1]+4,String(Math.round(settings.maxSpeed*i/count)),'scale-number');
      }
    }
    txt(sx,cy-37,'SPEED','dial-label');
    refs.needle = make('g',{class:'needle'});
    make('path',{d:`M ${sx-10} ${cy-3} L ${sx+113} ${cy} L ${sx-10} ${cy+3} Z`,class:'needle-body'},refs.needle);
    refs.needle.dataset.cx=sx; refs.needle.dataset.cy=cy;
    make('circle',{cx:sx,cy,r:8,class:'pivot'});
    refs.speed=txt(sx,cy+52,'—','speed-value');
    txt(sx,cy+72,settings.unit,'unit-label');
    base(hx,cy,r);
    for(let i=0;i<48;i++) {
      const a=135+i*270/48;
      const node=make('path',{d:arc(hx,cy,133,a,a+3.8),class:'hull-segment'});
      (refs.segments ||= []).push(node);
    }
    txt(hx,cy-85,'HULL CONDITION','dial-label');
    refs.hull=txt(hx,cy-52,'—','hull-value');
    txt(hx,cy-28,'MASTER MODE','end-label');
    refs.mode=txt(hx,cy-6,'—','mode-value');
    const positions=[[-60,24],[-20,24],[20,24],[60,24],[-40,65],[0,65],[40,65]];
    refs.icons={};
    names.forEach((name,index)=>{
      const [dx,dy]=positions[index];
      const g=make('g',{class:'status-icon',transform:`translate(${hx+dx-12} ${cy+dy-12})`});
      const title=make('title',{},g); title.textContent=name;
      make('path',{d:icons[name]},g); refs.icons[name]=g;
    });
    if(settings.showFuel) small(906,205,'QT FUEL','quantum');
  }
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function speedIn(raw,from,to) {
    const perSecond = from==='km/h'?raw/3.6:from==='mph'?raw*0.44704:raw;
    return to==='km/h'?perSecond*3.6:to==='mph'?perSecond/0.44704:perSecond;
  }
  function fuel(id,value) {
    if(!refs[id]) return;
    const valid=typeof value==='number' && value>=0 && value<=1;
    refs[id].textContent=valid?Math.round(value*100)+'%':'—';
    const cx=id==='hydrogen'?94:906;
    refs[id+'Arc'].setAttribute('d',arc(cx,205,57,135,135+270*(valid?Math.max(.001,value):.001)));
  }
  function icon(name,state) {
    if(refs.icons[name]) refs.icons[name].setAttribute('class','status-icon '+(state||'unavailable'));
  }
  function update(data) {
    settings={...settings,...data.settings}; lastFrame=data.frame;
    const nextKey=JSON.stringify([settings.maxSpeed,settings.unit,settings.showFuel]);
    if(nextKey!==key) { key=nextKey; build(); }
    const f=lastFrame || {};
    const demo=settings.mode==='demo';
    const speed=typeof f.speed==='number'?speedIn(f.speed,demo?'m/s':settings.rawUnit,settings.unit):null;
    refs.speed.textContent=speed===null?'—':String(Math.round(Math.max(0,speed)));
    const angle=135+270*clamp((speed||0)/settings.maxSpeed,0,1);
    refs.needle.setAttribute('transform',`rotate(${angle} ${refs.needle.dataset.cx} ${refs.needle.dataset.cy})`);
    refs.speed.setAttribute('class','speed-value'+(settings.warningSpeed>0 && speed>=settings.warningSpeed?' speed-alert':''));
    refs.hull.textContent=typeof f.hull==='number'?Math.round(f.hull*100)+'%':'—';
    refs.mode.textContent=f.mode && f.mode!=='UNSPECIFIED'?f.mode:'—';
    refs.segments.forEach((n,i)=>n.setAttribute('class','hull-segment'+(typeof f.hull==='number' && i<Math.round(f.hull*48)?(f.hull<.3?' critical':f.hull<.65?' warning':' filled'):'')));
    fuel('hydrogen',f.hydrogen); fuel('quantum',f.quantum);
    for(const n of ['lights','power','engine']) icon(n,f[n]===true?'active':f[n]===false?'off':null);
    for(const n of ['cooling','proximity','sensors','thrusters']) icon(n,f.warnings?.[n]==='off'?'off':f.warnings?.[n]);
    el('vehicleName').textContent=f.name || '—';
    el('heading').textContent=typeof f.heading==='number'?String(Math.round(f.heading)%360).padStart(3,'0')+'°':'—';
    el('temperature').textContent=typeof f.temperature==='number'?Math.round(f.temperature)+' °C':'—';
    el('sourceLabel').textContent=data.status || 'Waiting';
    root.classList.toggle('is-live',data.status?.startsWith('Live') || data.status==='Demo mode');
  }
  function clock() { el('clock').textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false}); }
  clock(); setInterval(clock,1000);
  update({settings,frame:null,status:'Connecting'});
  const stream=new EventSource('/events');
  stream.onmessage=e=>{ try { update(JSON.parse(e.data)); } catch(err) { console.error(err); } };
  stream.onerror=()=>update({settings,frame:null,status:'Display disconnected'});
})();
