-- The earlier range/source check can evaluate to NULL for incomplete tuples.
-- Keep it for range, city and URL validation; add a strictly boolean check.
-- Do not rewrite applied migration history or alter existing catalog data.
alter table public.residency_programs
  add constraint residency_programs_map_location_complete check (
    (
      map_latitude is null
      and map_longitude is null
      and map_coordinate_source_url is null
    )
    or (
      map_latitude is not null
      and map_longitude is not null
      and map_coordinate_source_url is not null
    )
  );
