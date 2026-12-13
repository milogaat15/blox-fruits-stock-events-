-- Opcional: eventos compartidos sin cuentas. Los perfiles/favoritos se guardan localmente.
create extension if not exists pgcrypto;
create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 70),
  icon text not null default '⚔️',
  host text not null check (char_length(host) between 2 and 24),
  sea text not null,
  visibility text not null check (visibility in ('public','private')),
  description text not null default '' check (char_length(description) <= 180),
  server_link text,
  owner_key uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '6 hours'
);
create index if not exists community_events_active_idx on public.community_events (expires_at, created_at desc);
alter table public.community_events enable row level security;
drop policy if exists "Anyone can read active events" on public.community_events;
create policy "Anyone can read active events" on public.community_events for select to anon, authenticated using (expires_at > now());
drop policy if exists "Anyone can create events" on public.community_events;
create policy "Anyone can create events" on public.community_events for insert to anon, authenticated with check (char_length(host) between 2 and 24 and char_length(title) between 2 and 70 and expires_at <= now() + interval '7 hours');
-- La demo no habilita edición/borrado público. Para producción añade límites anti-spam (Edge Function/CAPTCHA).
