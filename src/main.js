
import fruits from './fruits.json';
import { createClient } from '@supabase/supabase-js';

const $ = (s) => document.querySelector(s);
const STORE = 'bfse-v3';
const PRIVATE_LINKS = 'bf-private-server-links-v1';

const EVENT_TYPES = [
 ['ship-raid','Incursión de barcos','Sea 2 y 3','🚢'],
 ['haunted-ship-raid','Incursión de barcos embrujados','Sea 3','👻'],
 ['sea-beast','Sea Beast','Sea 2 y 3','🐋'],
 ['rumbling-waters','Aguas retumbantes','Sea 2 y 3','🌊'],
 ['terror-shark','Terror Shark','Sea 3','🦈'],
 ['kitsune-island','Isla Kitsune','Sea 3','🦊'],
 ['mirage-island','Isla Espejismo','Sea 3','🏝️'],
 ['prehistoric-island','Isla prehistórica','Sea 3','🦖'],
 ['leviathan','Leviathan','Sea 3','🐋'],
 ['katakuri-v1','Katakuri V1','Sea 3','🍰'],
 ['katakuri-v2','Katakuri V2','Sea 3','🍰'],
 ['tyrant-of-the-skies','Tyrant of the Skies','Sea 3','🗿'],
 ['rip-indra','rip_indra','Sea 3','🏰'],
 ['cursed-captain','Cursed Captain','Sea 2','👻'],
 ['low','Low','Sea 2','🤖'],
 ['darkbeard','Darkbeard','Sea 2','🌑'],
 ['greybeard','Greybeard','Sea 1','⚓'],
 ['soul-reaper','Soul Reaper','Sea 3','💀']
].map(([id,title,sea,icon]) => ({id,title,sea,icon}));

const saved = (() => {
 try {
  return JSON.parse(localStorage.getItem(STORE) || '{}');
 } catch {
  return {};
 }
})();

const readPrivateLinks = () => {
 try {
  return JSON.parse(localStorage.getItem(PRIVATE_LINKS) || '{}');
 } catch {
  return {};
 }
};

const state = {
 name:saved.name||'',
 favorites:new Set(saved.favorites||[]),
 events:Array.isArray(saved.events)?saved.events:[],
 stock:null,
 filter:'all',
 lastRotation:saved.lastRotation||{},
 privateLinks:readPrivateLinks()
};

const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/,'');
const supabaseUrl=import.meta.env.VITE_SUPABASE_URL;
const supabaseKey=import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase=supabaseUrl&&supabaseKey
 ?createClient(supabaseUrl,supabaseKey,{
  auth:{persistSession:false,autoRefreshToken:false}
 })
 :null;

function persist(){
 localStorage.setItem(STORE,JSON.stringify({
  name:state.name,
  favorites:[...state.favorites],
  events:state.events,
  lastRotation:state.lastRotation
 }));
 localStorage.setItem(PRIVATE_LINKS,JSON.stringify(state.privateLinks));
}

function toast(message){
 const el=$('#toast');
 el.textContent=message;
 el.classList.add('show');
 clearTimeout(toast.t);
 toast.t=setTimeout(()=>el.classList.remove('show'),2600);
}

function fmt(n){
 return new Intl.NumberFormat('es').format(n);
}

function escapeHtml(s=''){
 return String(s).replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
 }[c]));
}

function safeUrl(s){
 try{
  const u=new URL(s);
  return u.protocol==='https:'?u.href:'';
 }catch{
  return '';
 }
}

function fruitImg(id){
 return `./fruits/${encodeURIComponent(id)}.webp`;
}

function fruitCard(f,stock=false){
 const favorite=state.favorites.has(f.id);

 return `<div class="${stock?'stock-fruit':'catalog-fruit'} ${favorite?'favorite':''}" ${stock?'':'data-fruit="'+escapeHtml(f.id)+'"'}>
 ${!stock?`<span class="fav-star">${favorite?'★':'☆'}</span>`:''}
 <img src="${fruitImg(f.id)}" alt="${escapeHtml(f.name)}" loading="lazy" onerror="this.outerHTML='<span class=&quot;fruit-placeholder&quot;>🍈</span>'">
 <b>${escapeHtml(f.name)}</b>${stock?`<small>${f.beli?fmt(f.beli)+' Beli':'Precio no confirmado'}</small>`:`<small>${({mythical:'Mítica',legendary:'Legendaria',rare:'Rara',uncommon:'Poco común',common:'Común'})[f.rarity]||'Fruta'}</small>`}
 </div>`;
}

function renderCatalog(){
 const q=$('#fruitSearch').value.toLowerCase();
 const r=$('#rarityFilter').value;

 const list=fruits.filter(f=>
  f.name.toLowerCase().includes(q)&&(r==='all'||f.rarity===r)
 );

 $('#fruitCatalog').innerHTML=list.map(f=>fruitCard(f)).join('')||
  '<p class="loading">No se encontraron frutas.</p>';

 $('#favCount').textContent=`${state.favorites.size} guardadas`;
}

function renderStockSide(target,side){
 const host=$(target);

 if(!side?.fruits?.length){
  host.innerHTML='<p class="loading">Stock no disponible. Intenta actualizar.</p>';
  return;
 }

 host.innerHTML=side.fruits.map(x=>{
  const f=fruits.find(z=>z.id.toLowerCase()===String(x.name).toLowerCase())||
   fruits.find(z=>z.name.toLowerCase()===String(x.id||'').toLowerCase());

  return f
   ?fruitCard({...f,beli:x.beli??f.beli},true)
   :`<div class="stock-fruit"><b>${escapeHtml(x.name)}</b></div>`;
 }).join('');
}

function countdown(iso){
 if(!iso)return '--:--:--';

 const ms=Math.max(0,new Date(iso).getTime()-Date.now());

 return [
  Math.floor(ms/3600000),
  Math.floor(ms%3600000/60000),
  Math.floor(ms%60000/1000)
 ].map(x=>String(x).padStart(2,'0')).join(':');
}

async function loadStock(force=false){
 $('#refreshStock').disabled=true;
 $('#normalNote').textContent='';
 $('#mirageNote').textContent='';

 try{
  const endpoint=`${apiBase}/api/stock${force?'?fresh=1':''}`;
  const response=await fetch(endpoint,{cache:'no-store'});

  if(!response.ok)throw new Error('La fuente de stock no respondió.');

  const data=await response.json();
  state.stock=data;

  renderStockSide('#normalStock',data.normal);
  renderStockSide('#mirageStock',data.mirage);

  $('#normalNote').textContent=data.normal?.note||'';
  $('#mirageNote').textContent=data.mirage?.note||'';

  $('#normalTimer').textContent=countdown(data.normal?.nextResetAt);
  $('#mirageTimer').textContent=countdown(data.mirage?.nextResetAt);

  checkFavoriteStock(data);

 }catch(e){
  const msg=location.hostname.endsWith('github.io')&&!apiBase
   ?'Configura VITE_API_BASE_URL con tu URL de Vercel.'
   :'No se pudo consultar el stock. Comprueba que la API esté desplegada en Vercel.';

  $('#normalStock').innerHTML=$('#mirageStock').innerHTML=`<p class="loading">${msg}</p>`;
  $('#normalNote').textContent=e.message;

 }finally{
  $('#refreshStock').disabled=false;
 }
}

function checkFavoriteStock(data){
 for(const channel of ['normal','mirage']){
  const side=data[channel];

  if(!side?.confirmed||!side.rotationKey)continue;

  const previous=state.lastRotation[channel];

  if(previous&&previous!==side.rotationKey){
   for(const item of side.fruits||[]){
    if(state.favorites.has(item.id)||state.favorites.has(item.name)){
     notify(`¡${item.name} apareció en el stock ${channel==='normal'?'normal':'Mirage'}!`);
    }
   }
  }

  state.lastRotation[channel]=side.rotationKey;
 }

 persist();
}

function notify(message){
 if('Notification'in window&&Notification.permission==='granted'){
  new Notification('Blox Fruits Stock Events',{body:message});
 }else{
  toast(message);
 }
}

function eventMatches(e){
 if(state.filter==='all')return true;

 return e.sea===state.filter||
  e.sea==='Sea 2 y 3'&&
  (state.filter==='Sea 2'||state.filter==='Sea 3');
}

function renderEvents(){
 const list=state.events.filter(eventMatches);

 $('#eventsList').innerHTML=list.length?list.map(e=>{
  const ownLink=state.privateLinks[e.id];
  const link=safeUrl(ownLink);

  return `<article class="event-card">
   <span class="pill">${escapeHtml(e.sea)} · 🔒 Servidor privado</span>
   <h3>${escapeHtml(e.icon||'⚔️')} ${escapeHtml(e.title)}</h3>
   <p>Organiza <b>${escapeHtml(e.host)}</b></p>
   <p>${escapeHtml(e.description||'Buscando jugadores para este evento.')}</p>
   <div class="event-meta">
    <small>${e.createdAt?new Date(e.createdAt).toLocaleString('es'):''}</small>
    ${link
     ?`<a class="button secondary" href="${link}" target="_blank" rel="noopener noreferrer">Mi enlace privado ↗</a>`
     :'<span class="pill">Enlace privado oculto</span>'}
   </div>
  </article>`;
 }).join(''):'<div class="panel"><p class="loading">Todavía no hay eventos publicados. ¡Crea el primero!</p></div>';
}

async function syncEvents(){
 if(!supabase)return;

 try{
  const {data,error}=await supabase.from('community_events')
   .select('id,title,icon,host,sea,description,created_at,expires_at')
   .gt('expires_at',new Date().toISOString())
   .order('created_at',{ascending:false})
   .limit(60);

  if(error)throw error;

  const remote=(data||[]).map(e=>({
   id:e.id,
   title:e.title,
   icon:e.icon,
   host:e.host,
   sea:e.sea,
   description:e.description,
   createdAt:e.created_at,
   remote:true
  }));

  const localOnly=state.events.filter(e=>
   !e.remote&&!remote.some(r=>r.id===e.id)
  );

  state.events=[...localOnly,...remote];

  persist();
  renderEvents();

 }catch(e){
  console.warn('Supabase events:',e.message);
 }
}

function updateProfile(){
 const n=state.name||'?';

 $('#profileAvatar').textContent=n[0].toUpperCase();
 $('#profileTop').textContent=n[0].toUpperCase();
 $('#playerName').value=state.name;
 $('#eventHost').value=state.name;
}

function makeOwner(){
 let id=localStorage.getItem('bf-owner');

 if(!id){
  id=crypto.randomUUID();
  localStorage.setItem('bf-owner',id);
 }

 return id;
}

$('#fruitCatalog').addEventListener('click',e=>{
 const card=e.target.closest('[data-fruit]');
 if(!card)return;

 const id=card.dataset.fruit;

 state.favorites.has(id)
  ?state.favorites.delete(id)
  :state.favorites.add(id);

 persist();
 renderCatalog();
});

$('#fruitSearch').addEventListener('input',renderCatalog);
$('#rarityFilter').addEventListener('change',renderCatalog);
$('#refreshStock').addEventListener('click',()=>loadStock(true));

$('#saveProfile').addEventListener('click',()=>{
 const name=$('#playerName').value.trim();

 if(name.length<2){
  toast('El nombre debe tener al menos 2 caracteres.');
  return;
 }

 state.name=name;
 persist();
 updateProfile();

 toast('Perfil guardado en este dispositivo.');
});

async function enableNotifications(){
 if(!('Notification'in window)){
  toast('Este navegador no admite notificaciones.');
  return;
 }

 const permission=await Notification.requestPermission();

 toast(permission==='granted'
  ?'Notificaciones activadas.'
  :'No se concedió permiso.');
}

$('#notifyButton').addEventListener('click',enableNotifications);
$('#notifyTop').addEventListener('click',enableNotifications);

$('#newEvent').addEventListener('click',()=>{
 $('#eventHost').value=state.name;
 $('#eventDialog').showModal();
});

$('#eventType').innerHTML=EVENT_TYPES.map(e=>
 `<option value="${e.id}">${e.icon} ${e.title} · ${e.sea}</option>`
).join('');

$('#eventForm').addEventListener('submit',async e=>{
 e.preventDefault();

 const info=EVENT_TYPES.find(x=>x.id===$('#eventType').value);
 const host=$('#eventHost').value.trim();
 const linkRaw=$('#eventLink').value.trim();
 const link=linkRaw?safeUrl(linkRaw):'';

 if(!info){
  toast('Selecciona un evento válido.');
  return;
 }

 if(host.length<2){
  toast('Escribe tu nombre de jugador.');
  return;
 }

 if(linkRaw&&!link){
  toast('El enlace debe ser una URL HTTPS válida.');
  return;
 }

 const item={
  id:crypto.randomUUID(),
  eventId:info.id,
  title:info.title,
  icon:info.icon,
  sea:$('#eventSea').value,
  host,
  description:$('#eventDescription').value.trim(),
  createdAt:new Date().toISOString(),
  remote:false
 };

 state.events.unshift(item);

 if(link)state.privateLinks[item.id]=link;

 persist();
 renderEvents();

 let published=false;

 if(supabase){
  const {data,error}=await supabase.from('community_events').insert({
   title:item.title,
   icon:item.icon,
   host:item.host,
   sea:item.sea,
   visibility:'public',
   description:item.description,
   owner_key:makeOwner(),
   expires_at:new Date(Date.now()+6*3600000).toISOString()
  }).select('id,title,icon,host,sea,description,created_at').single();

  if(!error&&data){
   state.events=state.events.filter(x=>x.id!==item.id);

   const remoteItem={
    id:data.id,
    title:data.title,
    icon:data.icon,
    host:data.host,
    sea:data.sea,
    description:data.description,
    createdAt:data.created_at,
    remote:true
   };

   state.events.unshift(remoteItem);

   if(link)state.privateLinks[data.id]=link;

   delete state.privateLinks[item.id];

   published=true;

  }else{
   console.warn('No se pudo publicar el evento:',error?.message);
  }
 }

 persist();
 renderEvents();

 $('#eventDialog').close();
 $('#eventDescription').value='';
 $('#eventLink').value='';

 toast(supabase
  ?(published
   ?'Evento publicado. Tu enlace privado solo queda en este dispositivo.'
   :'Evento guardado localmente; no se pudo sincronizar.')
  :'Evento guardado localmente. Configura Supabase para compartirlo.');
});

document.querySelectorAll('.filter').forEach(b=>
 b.addEventListener('click',()=>{
  document.querySelectorAll('.filter').forEach(x=>
   x.classList.remove('active')
  );

  b.classList.add('active');
  state.filter=b.dataset.filter;

  renderEvents();
 })
);

document.querySelectorAll('.nav-item').forEach(a=>
 a.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(x=>
   x.classList.remove('active')
  );

  a.classList.add('active');
 })
);

updateProfile();
renderCatalog();
renderEvents();
loadStock();
syncEvents();

setInterval(()=>{
 if(state.stock){
  $('#normalTimer').textContent=countdown(state.stock.normal?.nextResetAt);
  $('#mirageTimer').textContent=countdown(state.stock.mirage?.nextResetAt);
 }
},1000);

setInterval(()=>{
 if(document.visibilityState==='visible')loadStock();
},60000);

setInterval(syncEvents,60000);
