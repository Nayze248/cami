const $=id=>document.getElementById(id);
const NAMES={1:'Récupération',2:'Échauffement',3:'Allure soutenue',5:'Effort intense'};
function read(k){try{return JSON.parse(localStorage.getItem(k))||[]}catch(e){return[]}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){alert('Sauvegarde impossible sur ce navigateur.')}}
let pts=[],blocks=[],map,line,dots,start=null,picking=false,hist=[],busy=false;
function setStart(p){
  start=p;picking=false;
}
async function addPoint(p){
  if(busy)return;
  const last=pts[pts.length-1];
  let seg=[p];
  if(last&&$('snap').checked){
    busy=true;say('Calcul du tracé…');
    try{const r=await route([last,p],$('sport').value);seg=r.geometry.coordinates.map(q=>[q[1],q[0]]);say(r.fallback?'Profil indisponible : tracé vélo polyvalent utilisé.':'')}
    catch(e){say('Itinéraire introuvable : point relié en ligne droite.')}
    await wait(1100);busy=false;
    if(pts[pts.length-1]!==last)return;
  }
  hist.push(pts.length);pts.push(...seg);draw();
}
const hm=m=>{m=Math.round(m);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const km=p=>p.slice(1).reduce((s,q,i)=>s+L.latLng(p[i]).distanceTo(q),0)/1000;
function draw(){
  const d=window.L?km(pts):0,v=+$('speed').value;
  $('stats').textContent=d.toFixed(2).replace('.',',')+' km, environ '+hm(v>0?d/v*60:0);
  if(!map)return;
  line.setLatLngs(pts);dots.clearLayers();
  (pts.length>60?[pts[0],pts[pts.length-1]]:pts).forEach((p,i)=>L.circleMarker(p,{radius:6,color:'#000',fillColor:i?'#000':'#fff',fillOpacity:1}).addTo(dots));
}
if(window.L){
  map=L.map('map').setView([46.6,2.4],6);
  const osm='© OpenStreetMap';
  const ign=L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',{attribution:'© IGN',maxZoom:19}).addTo(map);
  const trail=n=>L.tileLayer('https://tile.waymarkedtrails.org/'+n+'/{z}/{x}/{y}.png',{attribution:osm+', Waymarked Trails'});
  L.control.layers({
    'Routes et sentiers (IGN)':ign,
    'Carte vélo (CyclOSM)':L.tileLayer('https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',{attribution:osm+', CyclOSM'}),
    'Épurée noir et blanc':L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',{attribution:osm+', © CARTO',className:'mono'})
  },{'Itinéraires vélo balisés':trail('cycling'),'Itinéraires VTT balisés':trail('mtb')}).addTo(map);
  line=L.polyline([],{color:'#000',weight:4}).addTo(map);
  dots=L.layerGroup().addTo(map);
  map.on('click',e=>{
    const p=[e.latlng.lat,e.latlng.lng];
    if(busy)return;
    if(goal){goalClick(p);return}
    cancelPending();
    if(picking){clearChoices();pts=[p];hist=[];setStart(p);say('Départ placé. Tracez votre parcours ou créez une boucle.');draw()}
    else addPoint(p);
  });
}else $('map').textContent='Carte indisponible : vérifiez votre connexion internet.';
function list(el,key,label,load){
  el.textContent='';
  const items=read(key);
  if(!items.length)el.textContent='Rien d’enregistré pour le moment.';
  items.forEach((it,i)=>{
    const li=document.createElement('li'),s=document.createElement('span'),a=document.createElement('button'),b=document.createElement('button'),g=document.createElement('span');
    s.textContent=label(it);a.textContent='Ouvrir';b.textContent='Supprimer';
    a.onclick=()=>load(it);
    b.onclick=()=>{items.splice(i,1);write(key,items);refresh()};
    g.append(a,' ',b);li.append(s,g);el.append(li);
  });
}
function refresh(){
  list($('routes'),'routes',r=>r.name+({run:' (course)',road:' (route)',gravel:' (gravel)',mtb:' (VTT)'}[r.sport]||' (vélo)'),r=>{clearChoices();pts=r.pts.slice();hist=[];setStart(null);$('sport').value=r.sport==='bike'?'road':r.sport;syncSport();$('rname').value=r.name;draw();if(map&&pts.length)map.fitBounds(pts)});
  list($('sessions'),'sessions',s=>s.name+', '+hm(s.blocks.reduce((t,b)=>t+b.m,0)),s=>{blocks=s.blocks.slice();$('tname').value=s.name;drawT()});
}
function drawT(){
  const total=blocks.reduce((t,b)=>t+b.m,0);
  $('total').textContent='Durée totale : '+hm(total);
  $('bars').textContent='';$('blocks').textContent='';
  blocks.forEach((b,i)=>{
    const bar=document.createElement('div');
    bar.style.cssText='flex:'+b.m+';height:'+b.z*20+'%';$('bars').append(bar);
    const li=document.createElement('li'),x=document.createElement('button');
    li.textContent=NAMES[b.z]+', '+b.m+' min';x.textContent='Retirer';
    x.onclick=()=>{blocks.splice(i,1);drawT()};li.append(x);$('blocks').append(li);
  });
}
$('add').onclick=()=>{
  const z=+$('kind').value,m=+$('mins').value,n=Math.min(30,Math.floor(+$('reps').value));
  if(!(m>0&&n>0))return;
  for(let i=0;i<n;i++){blocks.push({z,m});if(n>1&&z>2)blocks.push({z:1,m:Math.max(1,Math.round(m/2))})}
  drawT();
};
function save(key,name,data){const a=read(key).filter(x=>x.name!==name);a.push({name,...data});write(key,a);refresh()}
$('saveR').onclick=()=>pts.length>1?save('routes',$('rname').value.trim()||'Parcours sans nom',{pts,sport:$('sport').value}):alert('Posez au moins deux points.');
$('saveT').onclick=()=>blocks.length?save('sessions',$('tname').value.trim()||'Séance sans nom',{blocks}):alert('Ajoutez au moins un bloc.');
$('undo').onclick=()=>{cancelPending();if(hist.length)pts.length=hist.pop();else pts.pop();if(!pts.length)setStart(null);draw()};
$('clear').onclick=()=>{cancelPending();clearChoices();pts=[];hist=[];setStart(null);say('');draw()};
$('loop').onclick=()=>{if(pts.length>1)addPoint(pts[0])};
let pending=null,goal=null;
async function goalClick(p){
  if(!goal.a){
    goal.a=p;clearChoices();pts=[p];hist=[];setStart(p);draw();
    say('Départ placé. Touchez maintenant l’arrivée.');return;
  }
  const a=goal.a;busy=true;loading(true);say('Calcul de l’itinéraire…');
  try{
    const r=await route([a,p],$('sport').value);
    if(goal){
      pts=r.geometry.coordinates.map(q=>[q[1],q[0]]);hist=[1];goal=null;draw();map.fitBounds(line.getBounds());
      say((r.fallback?'Profil vélo polyvalent utilisé. ':'')+'Itinéraire du départ à l’arrivée créé.');
    }
  }catch(e){say('Itinéraire introuvable : touchez une autre arrivée.')}
  loading(false);
  await wait(1100);busy=false;
}
$('goal').onclick=()=>{
  if(!map||busy)return;
  cancelPending();picking=false;
  goal={a:pts.length===1?pts[0]:null};
  say(goal.a?'Touchez l’arrivée sur la carte.':'Touchez le départ sur la carte.');
};
function cancelPending(){goal=null;if(pending){pending.marker.remove();pending=null}$('confirm').hidden=true}
$('here').onclick=()=>{
  if(!map||busy)return;
  cancelPending();picking=false;
  const no=()=>say('Position indisponible : autorisez la localisation ou choisissez un départ sur la carte.');
  if(!navigator.geolocation)return no();
  say('Localisation en cours…');
  navigator.geolocation.getCurrentPosition(g=>{
    if(busy)return;
    cancelPending();
    const p=[g.coords.latitude,g.coords.longitude];
    pending={p,marker:L.circleMarker(p,{radius:9,color:'#000',weight:3,fillColor:'#fff',fillOpacity:1}).addTo(map)};
    map.setView(p,15);
    $('where').textContent='Votre position (précision d’environ '+Math.round(g.coords.accuracy)+' m)';
    $('confirm').hidden=false;
    say('Vérifiez le point sur la carte, puis validez.');
  },no,{enableHighAccuracy:true,timeout:10000});
};
$('cancel').onclick=()=>{cancelPending();say('Position non retenue.')};
$('ok').onclick=()=>{
  if(!pending||busy)return;
  const p=pending.p;
  cancelPending();clearChoices();pts=[p];hist=[];setStart(p);draw();
  say('Départ validé. Touchez « Aléatoire », « Proposer 3 parcours » ou tracez sur la carte.');
};
$('pick').onclick=()=>{cancelPending();picking=true;say('Touchez la carte à l’endroit du départ (le tracé actuel sera remplacé).')};
$('gpx').onclick=async()=>{
  if(pts.length<2)return alert('Posez au moins deux points.');
  const x='<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Cami" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>'+pts.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join('')+'</trkseg></trk></gpx>';
  const file=new File([x],'cami-parcours.gpx',{type:'application/gpx+xml'});
  // Sur téléphone, le menu de partage permet d'envoyer le parcours vers une autre application.
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='cami-parcours.gpx';a.click();
};
const say=t=>$('msg').textContent=$('loadtext').textContent=t;
const loading=on=>$('loader').hidden=!on;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function dest(p,d,a){return[p[0]+d*Math.cos(a)/111320,p[1]+d*Math.sin(a)/(111320*Math.cos(p[0]*Math.PI/180))]}
async function route(w,sport){
  if(sport==='run'){
    const c=w.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(';');
    const j=await (await fetch('https://routing.openstreetmap.de/routed-foot/route/v1/driving/'+c+'?overview=full&geometries=geojson&continue_straight=false')).json();
    if(j.code!=='Ok')throw new Error(j.code);
    return j.routes[0];
  }
  const c=w.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join('|');
  const get=async profile=>{
    const r=await fetch('https://brouter.de/brouter?lonlats='+c+'&profile='+profile+'&alternativeidx=0&format=geojson');
    if(!r.ok)throw new Error(r.status);
    const f=(await r.json()).features[0];
    return{distance:+f.properties['track-length'],geometry:f.geometry};
  };
  const wanted={road:'fastbike',gravel:'gravel',mtb:'mtb'}[sport]||'fastbike';
  try{return await get(wanted)}
  catch(e){if(wanted==='fastbike')throw e;const r=await get('trekking');r.fallback=true;return r}
}
let choices=[],origin=null;
function clearChoices(){choices=[];origin=null;$('choices').textContent=''}
function showChoice(i){
  pts=choices[i].pts.slice();hist=[1];draw();map.fitBounds(line.getBounds());
  [...$('choices').children].forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)});
}
function addChoice(c){
  choices.push(c);
  const i=choices.length-1,b=document.createElement('button');
  b.textContent='Parcours '+(i+1)+' · '+(c.distance/1000).toFixed(2).replace('.',',')+' km';
  b.onclick=()=>{if(!busy)showChoice(i)};$('choices').append(b);
}
async function findLoop(from,target,sport,angle){
  let best=null,r=target/(2*Math.PI*1.3);
  for(let i=0;i<6;i++){
    try{
      const c=dest(from,r,angle);
      const w=[from,...[.5,1,1.5].map(k=>dest(c,r,angle+Math.PI+k*Math.PI)),from];
      const res=await route(w,sport),err=Math.abs(res.distance-target);
      if(!best||err<best.err)best={err,res};
      if(err<target*.03){await wait(1100);break}
      r*=Math.min(1.6,Math.max(.6,target/res.distance));
    }catch(e){angle+=1}
    await wait(1100);
  }
  return best&&best.res;
}
async function makeLoops(from,count){
  const target=(+$('lkm').value)*1000+(+$('lm').value),sport=$('sport').value;
  if(!(target>=500&&target<=200000)){say('Choisissez une distance entre 500 m et 200 km.');return}
  const key=[from[0].toFixed(3),from[1].toFixed(3),target,sport].join();
  if(key!==origin){clearChoices();origin=key}
  busy=true;$('gen').disabled=$('three').disabled=true;loading(true);
  const first=choices.length,base=Math.random()*2*Math.PI;
  let found=0,fallback=false;
  for(let n=0;n<count;n++){
    say(count>1?'Recherche du parcours '+(n+1)+' sur '+count+'…':'Recherche d’un parcours…');
    const res=await findLoop(from,target,sport,base+n*2*Math.PI/count);
    if(!res)continue;
    found++;fallback=fallback||res.fallback;
    addChoice({pts:res.geometry.coordinates.map(q=>[q[1],q[0]]),distance:res.distance});
  }
  busy=false;$('gen').disabled=$('three').disabled=false;loading(false);
  if(!found){say('Aucune boucle trouvée. Vérifiez la connexion puis réessayez.');return}
  showChoice(first);
  say((fallback?'Profil vélo polyvalent utilisé. ':'')+(count>1?'Touchez un parcours pour l’afficher.':'Nouveau parcours affiché. Touchez à nouveau « Aléatoire » pour un autre.'));
}
function loops(count){
  if(!map||busy)return;
  cancelPending();
  const from=start||pts[0];
  if(from){setStart(from);return makeLoops(from,count)}
  const fallback=()=>say('Position indisponible : choisissez un départ sur la carte, puis relancez.');
  if(!navigator.geolocation)return fallback();
  say('Localisation en cours…');
  navigator.geolocation.getCurrentPosition(g=>{if(!busy)makeLoops([g.coords.latitude,g.coords.longitude],count)},fallback,{enableHighAccuracy:true,timeout:10000});
}
$('gen').onclick=()=>loops(1);
$('three').onclick=()=>loops(3);
$('speed').oninput=draw;
const sportButtons=[...$('sports').children];
function syncSport(){sportButtons.forEach(b=>{const on=b.dataset.s===$('sport').value;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
sportButtons.forEach(b=>b.onclick=()=>{if(busy)return;$('sport').value=b.dataset.s;$('sport').onchange()});
const stepKm=d=>$('lkm').value=Math.min(200,Math.max(0,(+$('lkm').value||0)+d));
$('less').onclick=()=>stepKm(-1);$('more').onclick=()=>stepKm(1);
$('mine').onclick=()=>{tab(false);$('saved').scrollIntoView({behavior:'smooth'})};
$('sport').onchange=()=>{syncSport();$('speed').value={run:10,road:25,gravel:20,mtb:15}[$('sport').value];draw()};
function tab(t){$('route').hidden=t;$('train').hidden=!t;$('tabR').classList.toggle('on',!t);$('tabT').classList.toggle('on',t);if(!t&&map)map.invalidateSize()}
$('tabR').onclick=()=>tab(false);$('tabT').onclick=()=>tab(true);
draw();drawT();refresh();
