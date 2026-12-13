
const FRUITS = [
  ['Rocket',5000,50],['Spin',7500,75],['Blade',30000,100],
  ['Spring',60000,180],['Bomb',80000,220],['Smoke',100000,250],
  ['Spike',180000,380],['Flame',250000,550],['Ice',350000,750],
  ['Sand',420000,850],['Dark',500000,950],['Eagle',550000,975],
  ['Diamond',600000,1000],['Light',650000,1100],
  ['Rubber',750000,1200],['Ghost',940000,1275],
  ['Magma',960000,1300],['Quake',1000000,1500],
  ['Buddha',1200000,1650],['Love',1300000,1700],
  ['Creation',1400000,1750],['Spider',1500000,1800],
  ['Sound',1700000,1900],['Phoenix',1800000,2000],
  ['Portal',1900000,2000],['Lightning',2100000,2100],
  ['Pain',2300000,2200],['Blizzard',2400000,2250],
  ['Gravity',2500000,2300],['Mammoth',2700000,2350],
  ['T-Rex',2700000,2350],['Dough',2800000,2400],
  ['Shadow',2900000,2425],['Venom',3000000,2450],
  ['Gas',3200000,2500],['Spirit',3400000,2550],
  ['Tiger',5000000,3000],['Yeti',5000000,3000],
  ['Magnet',6000000,3500],['Kitsune',8000000,4000],
  ['Control',9000000,4000],['Dragon',15000000,5000]
];

const SECTIONS = [
  'current-stock',
  'last-stock',
  'current-mirage-stock',
  'last-mirage-stock'
];

const boundary = (now,h,next) => {
  const step = h * 3600000;
  const start = Math.floor(now / step) * step;
  return new Date(next ? start + step : start).toISOString();
};

const money = s => {
  const n = Number(String(s).replace(/[^\d]/g,''));
  return Number.isFinite(n) && n > 0 ? n : null;
};

function section(html,id) {
  const start = html.indexOf(`id="${id}"`);
  if (start < 0) return '';

  const tail = html.slice(start + id.length + 5);
  let end = tail.length;

  for (const other of SECTIONS) {
    if (other === id) continue;
    const at = tail.indexOf(`id="${other}"`);
    if (at >= 0 && at < end) end = at;
  }

  return tail.slice(0,Math.min(end,50000));
}

function parse(html,id) {
  const block = section(html,id);

  const re = /font-weight:\s*800[^>]*>([^<]+)<\/a>[\s\S]*?__money\.webp[\s\S]*?>\s*([\d,]+)[\s\S]*?__robux\.webp[\s\S]*?>\s*([\d,]+)/g;

  const seen = new Set();
  const out = [];

  for (const m of block.matchAll(re)) {
    const name = m[1]?.replace(/\s+/g,' ').trim();

    if (!name || name.length > 32 || seen.has(name.toLowerCase())) continue;

    seen.add(name.toLowerCase());

    const known = FRUITS.find(
      x => x[0].toLowerCase() === name.toLowerCase()
    );

    out.push({
      id: known?.[0] || name,
      name,
      beli: money(m[2]) || (known?.[1] || null),
      robux: money(m[3]) || (known?.[2] || null)
    });

    if (out.length >= 12) break;
  }

  return out;
}

function reset(html,id,now,h) {
  const block = section(html,id);
  const stamp = block.match(/data-bfs-reset="(\d+)"/)?.[1];

  if (stamp) {
    const at = Number(stamp) * 1000;

    if (at > now - 20000 && at - now <= h * 3600000 + 900000) {
      return new Date(at).toISOString();
    }
  }

  return boundary(now,h,true);
}

function valid(a) {
  const names = new Set(a.map(x => x.name.toLowerCase()));

  return names.has('rocket') &&
    names.has('spin') &&
    a.length >= 2 &&
    a.length <= 12;
}

export default async function handler(req,res) {
  res.setHeader(
    'Cache-Control',
    's-maxage=45, stale-while-revalidate=90'
  );

  res.setHeader('Access-Control-Allow-Origin','*');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  try {
    const now = Date.now();

    const response = await fetch(
      `https://blox-fruits-wiki.com/wiki/stock/?v=${now}`,
      {
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; BloxFruitStock/2.0)',
          'accept': 'text/html',
          'accept-language': 'en'
        },
        signal: AbortSignal.timeout(12000)
      }
    );

    if (!response.ok) {
      throw new Error(`stock-http-${response.status}`);
    }

    const html = await response.text();

    if (
      !html.includes('id="current-stock"') ||
      !html.includes('id="current-mirage-stock"')
    ) {
      throw new Error('stock-page-format-changed');
    }

    const recorded = html.match(
      /Stock recorded\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+UTC/i
    );

    const seen = recorded
      ? Date.parse(`${recorded[1]}T${recorded[2]}:00Z`)
      : null;

    const normal = parse(html,'current-stock');
    const mirage = parse(html,'current-mirage-stock');

    const normalOk = valid(normal);
    const mirageOk = valid(mirage);

    const stale = seen !== null &&
      seen < Math.floor(now / 14400000) * 14400000 - 90000;

    const side = (items,ok,id,h) => ({
      confirmed: ok && !stale,
      fruits: ok && !stale ? items : [],
      previous: [],
      rotationKey: ok && !stale
        ? `${id}:${boundary(now,h,false)}`
        : null,
      nextResetAt: reset(html,id,now,h),
      note: ok && !stale
        ? null
        : stale
          ? 'La fuente muestra una rotación anterior.'
          : 'No se pudo confirmar esta rotación.'
    });

    res.status(200).json({
      fetchedAt: new Date(now).toISOString(),
      normal: side(normal,normalOk,'current-stock',4),
      mirage: side(mirage,mirageOk,'current-mirage-stock',2)
    });

  } catch(error) {
    res.status(502).json({
      error: 'stock_unavailable',
      message: 'No se pudo consultar la fuente de stock. Intenta de nuevo más tarde.'
    });
  }
}
