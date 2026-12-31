-- Saves a place or a review in one step, so a lost connection can't leave half of it.
-- These run with the caller's own permissions: only the owner can write.

create function public.am_i_owner() returns boolean
language sql stable set search_path = '' as $$ select private.is_owner() $$;

create function public.save_city(c jsonb, move_pin boolean) returns bigint
language plpgsql set search_path = '' as $$
declare cid bigint;
begin
  insert into public.cities as x (name, country, lat, lng)
  values (btrim(c->>'name'), btrim(c->>'country'), (c->>'lat')::float8, (c->>'lng')::float8)
  on conflict (lower(name), lower(country)) do update
    set lat = case when move_pin then excluded.lat else x.lat end,
        lng = case when move_pin then excluded.lng else x.lng end
  returning id into cid;
  return cid;
end $$;

create function public.save_photos(list jsonb, for_place bigint, for_review bigint) returns void
language plpgsql set search_path = '' as $$
begin
  delete from public.photos where place_id = for_place or review_id = for_review;
  insert into public.photos (place_id, review_id, position, path, thumb_path, alt, bytes)
  select for_place, for_review, i, p->>'path', p->>'thumb_path', coalesce(p->>'alt', ''), (p->>'bytes')::int
  from jsonb_array_elements(coalesce(list, '[]')) with ordinality as e(p, i);
end $$;

create function public.save_place(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  pid bigint := (p->>'id')::bigint;
  tid bigint := (p->>'trip_id')::bigint;
  old_trip bigint;
  cid bigint := public.save_city(p->'city', true);
  start_id bigint;
begin
  if jsonb_typeof(p->'start_city') = 'object' then
    start_id := public.save_city(p->'start_city', false);
  end if;
  if tid is null then
    insert into public.trips (name, start_city_id)
    values (coalesce(nullif(btrim(p->>'trip_name'), ''), p->'city'->>'name'), start_id) returning id into tid;
  else
    update public.trips set start_city_id = start_id where id = tid;
  end if;

  if pid is null then
    insert into public.places (trip_id, city_id, position, month, arrived_by, summary)
    values (tid, cid, (select coalesce(max(position), 0) + 1 from public.places where trip_id = tid),
            (p->>'month')::date, p->>'arrived_by', coalesce(p->>'summary', ''))
    returning id into pid;
  else
    select trip_id into old_trip from public.places where id = pid;
    update public.places set
      position = case when old_trip = tid then position
                 else (select coalesce(max(x.position), 0) + 1 from public.places x where x.trip_id = tid) end,
      trip_id = tid, city_id = cid, month = (p->>'month')::date,
      arrived_by = p->>'arrived_by', summary = coalesce(p->>'summary', '')
    where id = pid;
    if not found then raise exception 'This place no longer exists, or you are not logged in as the owner.'; end if;
    delete from public.trips t where t.id = old_trip and not exists (select 1 from public.places x where x.trip_id = t.id);
  end if;

  delete from public.tips where place_id = pid;
  insert into public.tips (place_id, position, kind, name, advice)
  select pid, i, t->>'kind', t->>'name', coalesce(t->>'advice', '')
  from jsonb_array_elements(coalesce(p->'tips', '[]')) with ordinality as e(t, i);
  perform public.save_photos(p->'photos', pid, null);
  return pid;
end $$;

create function public.save_review(r jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  vid bigint := (r->>'id')::bigint;
  cid bigint := public.save_city(r->'city', false);
  rid bigint;
  old_rid bigint;
begin
  insert into public.restaurants as x (city_id, name, lat, lng, google_maps_url)
  values (cid, btrim(r->>'name'), (r->>'lat')::float8, (r->>'lng')::float8, nullif(btrim(r->>'google_maps_url'), ''))
  on conflict (lower(name), city_id) do update
    set name = excluded.name, lat = excluded.lat, lng = excluded.lng, google_maps_url = excluded.google_maps_url
  returning id into rid;

  if vid is null then
    insert into public.reviews (restaurant_id, rating, note, month)
    values (rid, (r->>'rating')::smallint, coalesce(r->>'note', ''), (r->>'month')::date) returning id into vid;
  else
    select restaurant_id into old_rid from public.reviews where id = vid;
    update public.reviews set restaurant_id = rid, rating = (r->>'rating')::smallint,
      note = coalesce(r->>'note', ''), month = (r->>'month')::date where id = vid;
    if not found then raise exception 'This review no longer exists, or you are not logged in as the owner.'; end if;
    delete from public.restaurants x where x.id = old_rid and not exists (select 1 from public.reviews v where v.restaurant_id = x.id);
  end if;
  perform public.save_photos(r->'photos', null, vid);
  return vid;
end $$;

-- Deleting the last place of a trip, or the last review of a restaurant, removes the empty parent too.
create function public.delete_place(pid bigint) returns void
language plpgsql set search_path = '' as $$
declare tid bigint;
begin
  delete from public.places where id = pid returning trip_id into tid;
  if tid is null then raise exception 'This place no longer exists, or you are not logged in as the owner.'; end if;
  delete from public.trips t where t.id = tid and not exists (select 1 from public.places x where x.trip_id = t.id);
end $$;

create function public.delete_review(vid bigint) returns void
language plpgsql set search_path = '' as $$
declare rid bigint;
begin
  delete from public.reviews where id = vid returning restaurant_id into rid;
  if rid is null then raise exception 'This review no longer exists, or you are not logged in as the owner.'; end if;
  delete from public.restaurants x where x.id = rid and not exists (select 1 from public.reviews v where v.restaurant_id = x.id);
end $$;

revoke all on function public.am_i_owner(), public.save_city(jsonb, boolean), public.save_photos(jsonb, bigint, bigint),
  public.save_place(jsonb), public.save_review(jsonb), public.delete_place(bigint), public.delete_review(bigint) from public, anon;
grant execute on function public.am_i_owner(), public.save_city(jsonb, boolean), public.save_photos(jsonb, bigint, bigint),
  public.save_place(jsonb), public.save_review(jsonb), public.delete_place(bigint), public.delete_review(bigint) to authenticated;
