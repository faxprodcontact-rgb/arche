-- Heure de réception posée par le serveur : les téléphones récupèrent « ce qui est arrivé depuis la dernière fois »
-- sans dépendre de l'horloge de chaque téléphone (une note prise hors ligne garde son heure à elle).
alter table public.evenements add column recu_le timestamptz not null default now();
create index evenements_recu_le on public.evenements (recu_le);

create function public.marquer_reception() returns trigger
language plpgsql set search_path = public as $$
begin
  new.recu_le := now();
  return new;
end
$$;

create trigger evenements_reception before insert or update on public.evenements
  for each row execute function public.marquer_reception();
