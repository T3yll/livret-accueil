-- Chaque logement reçoit sa section « Nos engagements », vide (donc invisible côté voyageur tant
-- qu'elle n'est pas remplie), comme les autres sections uniques.
create or replace function public.create_default_sections() returns trigger
language plpgsql set search_path = ''
as $$
begin
  insert into public.guide_sections (property_id, type, position)
  select new.id, t.type, t.position
  from (values
    ('arrival'::public.section_type, 0),
    ('wifi', 1),
    ('house', 2),
    ('departure', 3),
    ('contacts', 4),
    ('practical', 5),
    ('prepare', 6),
    ('commitments', 7)
  ) as t (type, position);
  return new;
end $$;

insert into public.guide_sections (property_id, type, position)
select p.id, 'commitments', coalesce((select max(s.position) + 1 from public.guide_sections s where s.property_id = p.id), 0)
from public.properties p
where not exists (select 1 from public.guide_sections s where s.property_id = p.id and s.type = 'commitments');
