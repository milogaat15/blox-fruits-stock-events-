# Blox Fruits Stock & Events — versión sin inicio de sesión

Aplicación web ligera y adaptable a móvil. Incluye stock normal/Mirage, catálogo de frutas, favoritos, perfil local por nombre, notificaciones del navegador y eventos de jugadores.

## Requisitos
- Node.js 20 o superior.
- Para desplegar stock en vivo: Vercel (la API está en `api/stock.js`).
- Supabase es opcional y solo se usa para compartir eventos. El perfil y favoritos funcionan sin Supabase y se guardan en el dispositivo.

## Ejecutar
```bash
npm install
npm run dev
```

## Desplegar en Vercel
1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. Importa el repositorio en Vercel. Framework: Vite; Build: `npm run build`; Output: `dist`.
3. Para eventos compartidos (opcional), crea un proyecto Supabase, ejecuta `supabase/schema.sql` en SQL Editor y añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno. Usa solo la clave pública anon/publishable; nunca pongas `service_role` en el navegador.
4. Redeploy después de añadir variables.

## GitHub Pages
La interfaz estática puede publicarse en GitHub Pages, pero la función `/api/stock` de Vercel no se ejecuta en Pages. Para tener stock en vivo, usa Vercel como hosting principal o configura una API proxy propia. Los eventos compartidos pueden funcionar en Pages si configuraste Supabase.

## Datos y privacidad
- No hay login, contraseña ni OAuth.
- Nombre, frutas favoritas y eventos creados localmente se almacenan en `localStorage` del navegador. Borrar datos del sitio elimina esos datos.
- Las notificaciones requieren permiso del navegador y que la página esté abierta o activa; no son notificaciones push garantizadas en segundo plano.
- Los eventos compartidos son visibles públicamente mientras estén activos. El selector Público/Privado es una etiqueta visual; sin identidad autenticada no puede garantizar privacidad real. La política SQL de ejemplo permite inserciones anónimas; es una base para pruebas y necesita controles anti-spam antes de abrirla a gran escala.
- Los datos del stock se obtienen desde Blox Fruits Wiki a través de la función Vercel y pueden dejar de actualizarse si cambia el HTML de origen.

## Verificación
Ejecuta `npm run build`. La función de stock se verifica al llamarla en Vercel; no se puede confirmar desde el build local que la web externa esté disponible ni que sus selectores no hayan cambiado.
