# Blox Fruits Stock & Events

Web adaptable a móviles con stock normal/Mirage, catálogo de 42 frutas, favoritos, perfil local, notificaciones y eventos.

## Instalar
Requiere Node.js 20 o superior.
```bash
npm install
npm run dev
```

## Variables de entorno
Copia `.env.example` a `.env` si ejecutas localmente:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_BASE_URL` (opcional; URL base de Vercel cuando la web se publica en GitHub Pages).

En Vercel, la API de stock se encuentra en `api/stock.js`. Si la web se publica en GitHub Pages, configura `VITE_API_BASE_URL` con la URL base del proyecto Vercel, sin `/api/stock`.

## Supabase
Ejecuta el archivo `schema.sql` en Supabase → SQL Editor. Añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno y vuelve a desplegar.

Los anuncios de eventos se comparten públicamente para que otros jugadores puedan encontrarlos. Todos los eventos requieren servidor privado. El enlace del servidor se guarda solo en el almacenamiento local del dispositivo que lo creó; no se envía a Supabase ni se muestra en las consultas públicas. Si borras los datos del navegador o cambias de dispositivo, el enlace local se pierde.

**Importante:** el enlace privado solo lo conserva el dispositivo del creador. Para que otro jugador pueda entrar, el creador tendrá que compartirle el enlace por un canal privado fuera de esta página.

## Privacidad y límites
No hay cuentas ni autenticación de usuarios. Los nombres y favoritos se guardan localmente. La política de Supabase permite consultar eventos activos y crear anuncios, pero no guarda enlaces de servidores. Para producción abierta se recomienda añadir protección anti-spam.

## Compilar
```bash
npm run build
```
