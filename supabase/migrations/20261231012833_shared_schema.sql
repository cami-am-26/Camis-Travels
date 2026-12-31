-- Shared database for Cami's Travels and Restaurant recommendations.
-- Everyone can read. Only accounts listed in private.owners can write.

create schema private;
revoke all on schema private from public;

create table private.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.owners enable row level security;

create function private.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.owners where user_id = (select auth.uid())) $$;
revoke all on function private.is_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_owner() to authenticated;

-- Shared ------------------------------------------------------------------
create table public.cities (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  country text not null check (char_length(btrim(country)) between 1 and 120),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180)
);
create unique index cities_name_country on public.cities (lower(name), lower(country));

-- Cami's Travels ----------------------------------------------------------
create table public.trips (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  start_city_id bigint references public.cities (id) on delete restrict
);
create index on public.trips (start_city_id);

create table public.places (
  id bigint generated always as identity primary key,
  trip_id bigint not null references public.trips (id) on delete cascade,
  city_id bigint not null references public.cities (id) on delete restrict,
  position smallint not null default 1 check (position >= 1),
  month date not null check (extract(day from month) = 1), -- month and year only
  arrived_by text check (arrived_by in ('Plane', 'Train', 'Bus', 'Car', 'Boat')),
  summary text not null default '' check (char_length(summary) <= 5000),
  unique (trip_id, position) deferrable initially deferred
);
create index on public.places (city_id);

create table public.tips (
  id bigint generated always as identity primary key,
  place_id bigint not null references public.places (id) on delete cascade,
  position smallint not null default 1 check (position >= 1),
  kind text not null check (kind in ('Do', 'See', 'Eat', 'Buy')),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  advice text not null default '' check (char_length(advice) <= 600)
);
create index on public.tips (place_id);

-- Restaurant recommendations ----------------------------------------------
create table public.restaurants (
  id bigint generated always as identity primary key,
  city_id bigint not null references public.cities (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  google_maps_url text check (google_maps_url ~ '^https://' and char_length(google_maps_url) <= 500)
);
create index on public.restaurants (city_id);
create unique index restaurants_name_city on public.restaurants (lower(name), city_id);

create table public.reviews (
  id bigint generated always as identity primary key,
  restaurant_id bigint not null references public.restaurants (id) on delete cascade,
  rating smallint not null check (rating between 0 and 7),
  note text not null default '' check (char_length(note) <= 200),
  month date not null default (date_trunc('month', now()))::date check (extract(day from month) = 1) -- month and year only
);
create index on public.reviews (restaurant_id);

-- Photos: files live in the "photos" bucket, details live here --------------
create table public.photos (
  id bigint generated always as identity primary key,
  place_id bigint references public.places (id) on delete cascade,
  review_id bigint references public.reviews (id) on delete cascade,
  position smallint not null, -- 1 is the cover
  path text not null unique,
  thumb_path text not null unique,
  alt text not null default '' check (char_length(alt) <= 300),
  bytes integer not null check (bytes > 0), -- both files together
  constraint one_parent check (num_nonnulls(place_id, review_id) = 1),
  constraint photo_limit check (position between 1 and case when place_id is not null then 10 else 2 end),
  unique (place_id, position) deferrable initially deferred,
  unique (review_id, position) deferrable initially deferred
);

-- Permissions ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['cities','trips','places','tips','restaurants','reviews','photos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "Everyone can read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "Owner can add" on public.%I for insert to authenticated with check ((select private.is_owner()))', t);
    execute format('create policy "Owner can edit" on public.%I for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()))', t);
    execute format('create policy "Owner can delete" on public.%I for delete to authenticated using ((select private.is_owner()))', t);
  end loop;
end $$;

-- Visitors don't see how much space photos use.
revoke select on public.photos from anon;
grant select (id, place_id, review_id, position, path, thumb_path, alt) on public.photos to anon;

-- Photo files: public links, 1 MB per file, only the owner can add, list or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg', 'image/webp']);

create policy "Owner can list photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (select private.is_owner()));
create policy "Owner can upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (select private.is_owner()));
create policy "Owner can replace photos" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (select private.is_owner()))
  with check (bucket_id = 'photos' and (select private.is_owner()));
create policy "Owner can delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (select private.is_owner()));
