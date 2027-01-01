-- Ratings can have half points, such as 4.5.
alter table public.reviews drop constraint reviews_rating_check;
alter table public.reviews alter column rating type numeric(2,1);
alter table public.reviews add constraint reviews_rating_check check (rating between 0 and 7 and rating * 2 = trunc(rating * 2));

create or replace function public.save_review(r jsonb) returns bigint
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
    values (rid, (r->>'rating')::numeric, coalesce(r->>'note', ''), (r->>'month')::date) returning id into vid;
  else
    select restaurant_id into old_rid from public.reviews where id = vid;
    update public.reviews set restaurant_id = rid, rating = (r->>'rating')::numeric,
      note = coalesce(r->>'note', ''), month = (r->>'month')::date where id = vid;
    if not found then raise exception 'This review no longer exists, or you are not logged in as the owner.'; end if;
    delete from public.restaurants x where x.id = old_rid and not exists (select 1 from public.reviews v where v.restaurant_id = x.id);
  end if;
  perform public.save_photos(r->'photos', null, vid);
  return vid;
end $$;
