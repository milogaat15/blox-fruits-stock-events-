-- Blox Fruits Stock & Events: eventos visibles, enlaces privados solo locales.
create extension if not exists pgcrypto;

create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 70),
  icon text not null default '⚔️',
  host text not null check (char_length(host) between 2 and 24),
  sea text not null check (sea in ('Sea 1','Sea 2','Sea 3','Sea 2 y 3')),
  visibility text not null default 'public' check (visibility = 'public'),
  description text not null default '' check (char_length(description) <= 180),
  owner_key uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '6 hours'
);

-- Migración segura de instalaciones anteriores.
alter table public.community_events add column if not exists owner_key uuid;
update public.community_events set owner_key = gen_random_uuid() where owner_key is null;
alter table public.community_events alter column owner_key set not null;
alter table public.community_events add column if not exists visibility text not null default 'public';
alter table public.community_events add column if not exists description text not null default '';
alter table public.community_events add column if not exists sea text;
alter table public.community_events add column if not exists icon text not null default '⚔️';
alter table public.community_events add column if not exists created_at timestamptz not null default now();
alter table public.community_events add column if not exists expires_at timestamptz not null default now() + interval '6 hours';

-- El enlace jamás debe almacenarse en una tabla legible por otros usuarios.
alter table public.community_events drop column if exists server_link;

create index if not exists community_events_active_idx
  on public.community_events (expires_at, created_at desc);

alter table public.community_events enable row level security;
drop policy if exists "Anyone can read active events" on public.community_events;
drop policy if exists "Anyone can create events" on public.community_events;
drop policy if exists "Public can read active events" on public.community_events;
drop policy if exists "Public can create events" on public.community_events;

create policy "Public can read active events"
  on public.community_events for select to anon, authenticated
  using (visibility = 'public' and expires_at > now());

create policy "Public can create events"
  on public.community_events for insert to anon, authenticated
  with check (
    visibility = 'public'
    and char_length(title) between 2 and 70
    and char_length(host) between 2 and 24
    and char_length(description) <= 180
    and expires_at > now()
    and expires_at <= now() + interval '7 hours'
  );

-- No se crea política de lectura/edición para enlaces: server_link fue eliminado.
