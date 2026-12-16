create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  period text not null,
  description text not null,
  highlights text[] not null default '{}',
  tech_stack text[] not null default '{}',
  live_url text,
  repo_url text,
  featured boolean not null default false,
  thumbnail_url text,
  created_at timestamptz not null default now()
);

alter table public.projects
  add column if not exists thumbnail_url text;

create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  tools text[] not null default '{}',
  description text not null,
  image_url text not null,
  crop_x double precision not null default 50,
  crop_y double precision not null default 50,
  crop_zoom double precision not null default 1,
  created_at timestamptz not null default now()
);

alter table public.artworks
  add column if not exists crop_x double precision not null default 50,
  add column if not exists crop_y double precision not null default 50,
  add column if not exists crop_zoom double precision not null default 1;

create table if not exists public.commission_settings (
  id integer primary key default 1 check (id = 1),
  status text not null default 'closed' check (status in ('open', 'waitlist', 'closed')),
  slots_available integer not null default 0 check (slots_available >= 0),
  turnaround text not null default '',
  tos text not null default ''
);

insert into public.commission_settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.commission_tiers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  price text not null,
  sample_image_url text,
  description text not null,
  deliverables text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.commission_requests (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_email text not null,
  social_handle text,
  tier_title text not null,
  description text not null,
  reference_links text[] not null default '{}',
  status text not null default 'new'
    check (status in ('new', 'accepted', 'in_progress', 'completed', 'declined')),
  created_at timestamptz not null default now()
);

create table if not exists public.shop_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Prints', 'Stickers', 'Digital', 'Zines')),
  price text not null,
  description text not null,
  image_url text not null,
  checkout_url text not null,
  in_stock boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.artworks enable row level security;
alter table public.commission_settings enable row level security;
alter table public.commission_tiers enable row level security;
alter table public.commission_requests enable row level security;
alter table public.shop_items enable row level security;

grant select on public.projects, public.artworks to anon, authenticated;
grant insert, update, delete on public.projects, public.artworks to authenticated;
grant select on public.commission_settings, public.commission_tiers, public.shop_items to anon, authenticated;
grant insert, update, delete on public.commission_settings, public.commission_tiers, public.shop_items to authenticated;
grant insert on public.commission_requests to anon, authenticated;
grant select, update, delete on public.commission_requests to authenticated;

drop policy if exists "Projects are publicly readable" on public.projects;
create policy "Projects are publicly readable"
  on public.projects for select
  to anon, authenticated
  using (true);

drop policy if exists "Only Colin can insert projects" on public.projects;
create policy "Only Colin can insert projects"
  on public.projects for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can update projects" on public.projects;
create policy "Only Colin can update projects"
  on public.projects for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can delete projects" on public.projects;
create policy "Only Colin can delete projects"
  on public.projects for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Project insert requires admin email" on public.projects;
create policy "Project insert requires admin email"
  on public.projects as restrictive for insert
  to public
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Project update requires admin email" on public.projects;
create policy "Project update requires admin email"
  on public.projects as restrictive for update
  to public
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Project delete requires admin email" on public.projects;
create policy "Project delete requires admin email"
  on public.projects as restrictive for delete
  to public
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Artwork is publicly readable" on public.artworks;
create policy "Artwork is publicly readable"
  on public.artworks for select
  to anon, authenticated
  using (true);

drop policy if exists "Only Colin can insert artworks" on public.artworks;
create policy "Only Colin can insert artworks"
  on public.artworks for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can update artworks" on public.artworks;
create policy "Only Colin can update artworks"
  on public.artworks for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can delete artworks" on public.artworks;
create policy "Only Colin can delete artworks"
  on public.artworks for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Artwork insert requires admin email" on public.artworks;
create policy "Artwork insert requires admin email"
  on public.artworks as restrictive for insert
  to public
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Artwork update requires admin email" on public.artworks;
create policy "Artwork update requires admin email"
  on public.artworks as restrictive for update
  to public
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Artwork delete requires admin email" on public.artworks;
create policy "Artwork delete requires admin email"
  on public.artworks as restrictive for delete
  to public
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Commission settings are publicly readable" on public.commission_settings;
create policy "Commission settings are publicly readable"
  on public.commission_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Only Colin can manage commission settings" on public.commission_settings;
create policy "Only Colin can manage commission settings"
  on public.commission_settings for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Commission tiers are publicly readable" on public.commission_tiers;
create policy "Commission tiers are publicly readable"
  on public.commission_tiers for select
  to anon, authenticated
  using (true);

drop policy if exists "Only Colin can manage commission tiers" on public.commission_tiers;
create policy "Only Colin can manage commission tiers"
  on public.commission_tiers for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Anyone can submit a commission request" on public.commission_requests;
create policy "Anyone can submit a commission request"
  on public.commission_requests for insert
  to anon, authenticated
  with check (status = 'new');

drop policy if exists "Only Colin can read commission requests" on public.commission_requests;
create policy "Only Colin can read commission requests"
  on public.commission_requests for select
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can update commission requests" on public.commission_requests;
create policy "Only Colin can update commission requests"
  on public.commission_requests for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Only Colin can delete commission requests" on public.commission_requests;
create policy "Only Colin can delete commission requests"
  on public.commission_requests for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

drop policy if exists "Shop items are publicly readable" on public.shop_items;
create policy "Shop items are publicly readable"
  on public.shop_items for select
  to anon, authenticated
  using (true);

drop policy if exists "Only Colin can manage shop items" on public.shop_items;
create policy "Only Colin can manage shop items"
  on public.shop_items for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com');

insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Portfolio media is publicly readable" on storage.objects;
create policy "Portfolio media is publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

drop policy if exists "Only Colin can upload portfolio media" on storage.objects;
create policy "Only Colin can upload portfolio media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-media'
    and (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );

drop policy if exists "Only Colin can update portfolio media" on storage.objects;
create policy "Only Colin can update portfolio media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  )
  with check (
    bucket_id = 'portfolio-media'
    and (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );

drop policy if exists "Only Colin can delete portfolio media" on storage.objects;
create policy "Only Colin can delete portfolio media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );

drop policy if exists "Portfolio uploads require admin email" on storage.objects;
create policy "Portfolio uploads require admin email"
  on storage.objects as restrictive for insert
  to public
  with check (
    bucket_id <> 'portfolio-media'
    or (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );

drop policy if exists "Portfolio updates require admin email" on storage.objects;
create policy "Portfolio updates require admin email"
  on storage.objects as restrictive for update
  to public
  using (
    bucket_id <> 'portfolio-media'
    or (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  )
  with check (
    bucket_id <> 'portfolio-media'
    or (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );

drop policy if exists "Portfolio deletes require admin email" on storage.objects;
create policy "Portfolio deletes require admin email"
  on storage.objects as restrictive for delete
  to public
  using (
    bucket_id <> 'portfolio-media'
    or (auth.jwt() ->> 'email') = 'cnesperanza707@gmail.com'
  );
