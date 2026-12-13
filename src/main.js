
import fruits from './fruits.json';
import { createClient } from '@supabase/supabase-js';

const $ = (s) => document.querySelector(s);
const STORE = 'bfse-v2';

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
 ['tyrant','Tyrant of the Skies','Sea 3','🗿'],
 ['rip-indra','rip_indra','Sea 3','🏰'],
 ['cursed-captain','Cursed Captain','Sea 2','👻'],
 ['low','Low','Sea 2','🤖'],
 ['darkbeard','Darkbeard','Sea 2','🌑'],
 ['greybeard','Greybeard','Sea 1','⚓'],
 ['soul-reaper','Soul Reaper','Sea 3','💀']
].map(([id,title,sea,icon]) => ({
 id,title,sea,icon
}));

const saved = (() => {
 try {
  return JSON.parse(localStorage.getItem(STORE) || '{}');
 } catch {
  return {};
 }
})();

const state = {
 name: saved.name || '',
 favorites: new Set(saved.favorites || []),
 events: saved.events || [],
 stock: null,
 filter: 'all',
 lastStock: {}
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = supabaseUrl && supabaseKey
 ? createClient(supabaseUrl,supabaseKey,{
    auth:{
     persistSession:false,
     autoRefreshToken:false
    }
   })
 : null;

function persist() {
 localStorage.setItem(STORE,JSON.stringify({
  name:state.name,
  favorites:[...state.favorites],
  events:state.events,
  lastStock:state.lastStock,
  lastRotation:state.lastRotation
 }));
}

function toast(message) {
 const el = $('#toast');
 el.textContent = message;
 el.classList.add('show');

 clearTimeout(toast.t);

 toast.t = setTimeout(
  () => el.classList.remove('show'),
  2400
 );
}

function fmt(n) {
 return new Intl.NumberFormat('es').format(n);
}

function fruitImg(id) {
 return `./fruits/${encodeURIComponent(id)}.webp`;
}

function fruitCard(f,stock=false) {
 const favorite = state.favorites.has(f.id);

 return `
  <div class="${stock?'stock-fruit':'catalog-fruit'} ${favorite?'favorite':''}"
   ${stock?'':'data-fruit="'+f.id+'"'}>
   ${!stock?`<span class="fav-star">${favorite?'★':'☆'}</span>`:''}
   <img src="${fruitImg(f.id)}"
    alt="${f.name}"
    loading="lazy"
    onerror="this.style.opacity='.25'">
   <b>${f.name}</b>
   ${stock
    ? `<small>${f.beli?fmt(f.beli)+' Beli':'Precio no confirmado'}</small>`
    : `<small>${
      f.rarity==='mythical'?'Mítica':
      f.rarity==='legendary'?'Legendaria':
      f.rarity==='rare'?'Rara':
      f.rarity==='uncommon'?'Poco común':'Común'
     }</small>`
   }
  </div>
 `;
}

function renderCatalog() {
 const q = $('#fruitSearch').value.toLowerCase();
 const r = $('#rarityFilter').value;

 const list = fruits.filter(f =>
  f.name.toLowerCase().includes(q) &&
  (r==='all' || f.rarity===r)
 );

 $('#fruitCatalog').innerHTML =
  list.map(f=>fruitCard(f)).join('') ||
  '<p class="loading">No se encontraron frutas.</p>';

 $('#favCount').textContent =
  `${state.favorites.size} guardadas`;
}

function renderStockSide(target,side) {
 const host = $(target);

 if (!side?.fruits?.length) {
  host.innerHTML =
   '<p class="loading">Stock no disponible. Intenta actualizar.</p>';
  return;
 }

 host.innerHTML = side.fruits.map(x => {
  const f =
   fruits.find(z=>z.id.toLowerCase()===x.name.toLowerCase()) ||
   fruits.find(z=>z.name.toLowerCase()===x.id?.toLowerCase());

  return f
   ? fruitCard({...f,beli:x.beli??f.beli},true)
   : `<div class="stock-fruit"><b>${x.name}</b></div>`;
 }).join('');
}

function countdown(iso) {
 if (!iso) return '--:--:--';

 const ms = Math.max(0,new Date(iso).getTime()-Date.now());

 return [
  Math.floor(ms/3600000),
  Math.floor(ms%3600000/60000),
  Math.floor(ms%60000/1000)
 ].map(x=>String(x).padStart(2,'0')).join(':');
}

async function loadStock(force=false) {
 $('#refreshStock').disabled = true;
 $('#normalNote').textContent = '';
 $('#mirageNote').textContent = '';

 try {
  const response = await fetch(
   `/api/stock${force?'?fresh=1':''}`,
   {cache:'no-store'}
  );

  if (!response.ok) {
   throw new Error('La fuente de stock no respondió.');
  }

  const data = await response.json();

  state.stock = data;

  renderStockSide('#normalStock',data.normal);
  renderStockSide('#mirageStock',data.mirage);

  $('#normalNote').textContent = data.normal?.note || '';
  $('#mirageNote').textContent = data.mirage?.note || '';

  $('#normalTimer').textContent =
   countdown(data.normal?.nextResetAt);

  $('#mirageTimer').textContent =
   countdown(data.mirage?.nextResetAt);

  checkFavoriteStock(data);

 } catch(e) {
  $('#normalStock').innerHTML =
   $('#mirageStock').innerHTML =
   '<p class="loading">No se pudo consultar el stock. El servicio de stock requiere desplegar la API en Vercel.</p>';

  $('#normalNote').textContent = e.message;

 } finally {
  $('#refreshStock').disabled = false;
 }
}

function checkFavoriteStock(data) {
 for (const channel of ['normal','mirage']) {
  const side = data[channel];

  if (!side?.confirmed || !side.rotationKey) continue;

  const previous = state.lastRotation?.[channel];

  if (previous && previous !== side.rotationKey) {
   for (const item of side.fruits || []) {
    if (
     state.favorites.has(item.id) ||
     state.favorites.has(item.name)
    ) {
     notify(
      `¡${item.name} apareció en el stock ${
       channel==='normal'?'normal':'Mirage'
      }!`
     );
    }
   }
  }

  if (!state.lastRotation) state.lastRotation = {};

  state.lastRotation[channel] = side.rotationKey;
 }

 persist();
}

function notify(message) {
 if (
  'Notification' in window &&
  Notification.permission === 'granted'
 ) {
  new Notification('Blox Fruits Stock Events',{
   body:message,
   icon:'/favicon.svg'
  });
 } else {
  toast(message);
 }
}

function renderEvents() {
 const list = state.events.filter(e =>
  state.filter==='all' || e.type===state.filter
 );

 $('#eventsList').innerHTML = list.length
  ? list.map(e=>`
    <article class="event-card">
     <span class="pill">
      ${e.sea} · ${e.type==='private'?'Privado':'Público'}
     </span>
     <h3>${e.icon} ${escapeHtml(e.title)}</h3>
     <p>Organiza <b>${escapeHtml(e.host)}</b></p>
     <p>${escapeHtml(e.description||'Buscando jugadores para este evento.')}</p>
     <div class="event-meta">
      <small>${new Date(e.createdAt).toLocaleString('es')}</small>
      ${
       e.link
        ? `<a class="button secondary"
           href="${safeUrl(e.link)}"
           target="_blank"
           rel="noopener">Unirme ↗</a>`
        : '<span class="pill">Local</span>'
      }
     </div>
    </article>
   `).join('')
  : `
    <div class="panel">
     <p class="loading">
      Todavía no hay eventos publicados. ¡Crea el primero!
     </p>
    </div>
   `;
}

function escapeHtml(s='') {
 return String(s).replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
 }[c]));
}

function safeUrl(s) {
 try {
  const u = new URL(s);
  return ['https:'].includes(u.protocol) ? u.href : '#';
 } catch {
  return '#';
 }
}

async function syncEvents() {
 if (!supabase) return;

 try {
  const {data,error} = await supabase
   .from('community_events')
   .select('*')
   .gt('expires_at',new Date().toISOString())
   .order('created_at',{ascending:false})
   .limit(60);

  if (error) throw error;

  if (data?.length) {
   state.events = data.map(e=>({
    id:e.id,
    title:e.title,
    icon:e.icon,
    host:e.host,
    sea:e.sea,
    type:e.visibility,
    description:e.description,
    link:e.server_link,
    createdAt:e.created_at
   }));

   persist();
   renderEvents();
  }

 } catch(e) {
  console.warn('Supabase events:',e.message);
 }
}

$('#fruitCatalog').addEventListener('click',e=>{
 const card = e.target.closest('[data-fruit]');

 if (!card) return;

 const id = card.dataset.fruit;

 state.favorites.has(id)
  ? state.favorites.delete(id)
  : state.favorites.add(id);

 persist();
 renderCatalog();
});

$('#fruitSearch').addEventListener('input',renderCatalog);
$('#rarityFilter').addEventListener('change',renderCatalog);

$('#refreshStock').addEventListener(
 'click',
 ()=>loadStock(true)
);

$('#saveProfile').addEventListener('click',()=>{
 const name = $('#playerName').value.trim();

 if (name.length < 2) {
  toast('El nombre debe tener al menos 2 caracteres.');
  return;
 }

 state.name = name;

 persist();
 updateProfile();

 toast('Perfil guardado en este dispositivo.');
});

function updateProfile() {
 const n = state.name || '?';

 $('#profileAvatar').textContent = n[0].toUpperCase();
 $('#profileTop').textContent = n[0].toUpperCase();
 $('#playerName').value = state.name;
 $('#eventHost').value = state.name;
}

async function enableNotifications() {
 if (!('Notification' in window)) {
  toast('Este navegador no admite notificaciones.');
  return;
 }

 const permission = await Notification.requestPermission();

 toast(
  permission==='granted'
   ? 'Notificaciones activadas.'
   : 'No se concedió permiso.'
 );
}

$('#notifyButton').addEventListener(
 'click',
 enableNotifications
);

$('#notifyTop').addEventListener(
 'click',
 enableNotifications
);

$('#newEvent').addEventListener('click',()=>{
 $('#eventHost').value = state.name;
 $('#eventDialog').showModal();
});

$('#eventType').innerHTML = EVENT_TYPES.map(e=>`
 <option value="${e.id}">
  ${e.icon} ${e.title} · ${e.sea}
 </option>
`).join('');

$('#eventForm').addEventListener('submit',async e=>{
 e.preventDefault();

 const info = EVENT_TYPES.find(
  x=>x.id===$('#eventType').value
 );

 const item = {
  id:crypto.randomUUID(),
  eventId:info.id,
  title:info.title,
  icon:info.icon,
  sea:$('#eventSea').value,
  host:$('#eventHost').value.trim(),
  type:$('#eventPrivacy').value,
  description:$('#eventDescription').value.trim(),
  link:$('#eventLink').value.trim(),
  createdAt:new Date().toISOString()
 };

 if (item.host.length < 2) {
  toast('Escribe tu nombre de jugador.');
  return;
 }

 state.events.unshift(item);
 persist();

 if (supabase) {
  const {error} = await supabase
   .from('community_events')
   .insert({
    id:item.id,
    title:item.title,
    icon:item.icon,
    host:item.host,
    sea:item.sea,
    visibility:item.type,
    description:item.description,
    server_link:item.link||null,
    owner_key:localStorage.getItem('bf-owner')||makeOwner(),
    expires_at:new Date(Date.now()+6*3600000).toISOString()
   });

  if (error) {
   toast('Guardado localmente; Supabase no respondió.');
  }
 }

 renderEvents();

 $('#eventDialog').close();
 $('#eventDescription').value = '';
 $('#eventLink').value = '';

 toast('Evento publicado.');
});

function makeOwner() {
 const id = crypto.randomUUID();
 localStorage.setItem('bf-owner',id);
 return id;
}

document.querySelectorAll('.filter').forEach(b=>{
 b.addEventListener('click',()=>{
  document.querySelectorAll('.filter').forEach(x=>
   x.classList.remove('active')
  );

  b.classList.add('active');
  state.filter = b.dataset.filter;

  renderEvents();
 });
});

document.querySelectorAll('.nav-item').forEach(a=>{
 a.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(x=>
   x.classList.remove('active')
  );

  a.classList.add('active');
 });
});

updateProfile();
renderCatalog();
renderEvents();
loadStock();
syncEvents();

setInterval(()=>{
 if (state.stock) {
  $('#normalTimer').textContent =
   countdown(state.stock.normal?.nextResetAt);

  $('#mirageTimer').textContent =
   countdown(state.stock.mirage?.nextResetAt);
 }
},1000);

setInterval(()=>{
 if (document.visibilityState==='visible') {
  loadStock();
 }
},60000);

setInterval(syncEvents,60000);
