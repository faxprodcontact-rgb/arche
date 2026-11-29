-- L'Arche, phase 2 : le carnet partagé entre les téléphones.
-- Les droits reprennent ceux de l'appli (src/core/droits.js) et sont vérifiés par la base elle-même.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tables ----------
create table public.enfants (
  id uuid primary key,
  prenom text not null,
  date_naissance date not null,
  sexe text not null default 'M' check (sexe in ('M', 'F')),
  modifie_le timestamptz not null default now()
);

create table public.membres (
  id uuid primary key,
  nom_affiche text not null,
  lien text,
  animal text,
  role text not null check (role in ('parent', 'famille')),
  parties_visibles text[] not null default '{}',
  peut_noter boolean not null default false,
  retire_le timestamptz,
  modifie_le timestamptz not null default now()
);

-- L'empreinte du code d'accès de chaque membre (jamais le code lui-même). Lisible par personne.
create table public.codes (
  membre_id uuid primary key references public.membres (id) on delete cascade,
  empreinte text not null unique,
  cree_le timestamptz not null default now()
);

-- Chaque téléphone connecté (session Supabase) est rattaché à un membre.
create table public.appareils (
  user_id uuid primary key references auth.users (id) on delete cascade,
  membre_id uuid not null references public.membres (id) on delete cascade,
  cree_le timestamptz not null default now()
);

create table public.evenements (
  id uuid primary key,
  enfant_id uuid references public.enfants (id),
  type text not null,
  debut timestamptz not null,
  fin timestamptz,
  fuseau text,
  donnees jsonb not null default '{}',
  auteur_id uuid references public.membres (id),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  supprime_le timestamptz
);
create index evenements_modifie_le on public.evenements (modifie_le);

-- Réglages partagés seulement (consignes de garde, durées du lait, prière du soir), une seule ligne.
create table public.reglages (
  id int primary key default 1 check (id = 1),
  valeurs jsonb not null default '{}',
  horodatages jsonb not null default '{}',
  modifie_le timestamptz not null default now()
);

-- ---------- Qui suis-je, et que puis-je faire ----------
create function public.mon_membre() returns public.membres
language sql stable security definer set search_path = public as $$
  select m.* from membres m join appareils a on a.membre_id = m.id
  where a.user_id = auth.uid() and m.retire_le is null limit 1
$$;

create function public.mon_id() returns uuid
language sql stable security definer set search_path = public as $$ select (mon_membre()).id $$;

create function public.est_parent() returns boolean
language sql stable security definer set search_path = public as $$ select coalesce((mon_membre()).role = 'parent', false) $$;

create function public.section_du_type(t text) returns text
language sql immutable as $$
  select case
    when t in ('biberon', 'tetee', 'repas', 'pot_lait') then 'repas'
    when t = 'sommeil' then 'sommeil'
    when t = 'couche' then 'couches'
    when t in ('temperature', 'medicament', 'vaccin', 'rendez_vous', 'note_sante') then 'sante'
    when t = 'mesure' then 'croissance'
    when t in ('premiere_fois', 'dent') then 'premieres_fois'
  end
$$;

create function public.peut_voir_type(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select est_parent() or coalesce(section_du_type(t) = any ((mon_membre()).parties_visibles), false)
$$;

create function public.peut_noter_type(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select est_parent() or (
    coalesce((mon_membre()).peut_noter, false)
    and t in ('biberon', 'repas', 'sommeil', 'couche', 'temperature', 'medicament')
    and peut_voir_type(t)
  )
$$;

create function public.peut_prendre_pot() returns boolean
language sql stable security definer set search_path = public as $$
  select est_parent() or (coalesce((mon_membre()).peut_noter, false) and peut_voir_type('pot_lait'))
$$;

-- ---------- Règles d'accès ----------
alter table public.enfants enable row level security;
alter table public.membres enable row level security;
alter table public.codes enable row level security;
alter table public.appareils enable row level security;
alter table public.evenements enable row level security;
alter table public.reglages enable row level security;

-- Le bébé : lu par tous les membres, modifié par les parents.
create policy enfants_lire on public.enfants for select to authenticated using (mon_id() is not null);
create policy enfants_parents on public.enfants for all to authenticated using (est_parent()) with check (est_parent());

-- La famille : lue par tous les membres (pour afficher qui a noté), gérée par les parents.
create policy membres_lire on public.membres for select to authenticated using (mon_id() is not null);
create policy membres_ajouter on public.membres for insert to authenticated with check (est_parent());
create policy membres_modifier on public.membres for update to authenticated using (est_parent()) with check (est_parent());

-- Les codes : aucune règle, donc personne ne les lit ; on passe par les fonctions plus bas.

-- Les téléphones : chacun voit seulement sa propre ligne.
create policy appareils_lire on public.appareils for select to authenticated using (user_id = auth.uid());

-- Les notes.
create policy evenements_lire on public.evenements for select to authenticated
  using (mon_id() is not null and peut_voir_type(type));
create policy evenements_ajouter on public.evenements for insert to authenticated
  with check (peut_noter_type(type) and auteur_id = mon_id());
create policy evenements_modifier on public.evenements for update to authenticated
  using (
    est_parent()
    or (auteur_id = mon_id() and peut_noter_type(type))
    or (type = 'sommeil' and fin is null and peut_noter_type('sommeil'))
    or (type = 'pot_lait' and peut_prendre_pot())
  )
  with check (
    est_parent()
    or (
      peut_voir_type(type)
      and (peut_noter_type(type) or (type = 'pot_lait' and peut_prendre_pot()))
      and (auteur_id = mon_id() or type in ('sommeil', 'pot_lait'))
    )
  );

-- Les réglages partagés : lus par tous les membres, modifiés par les parents.
create policy reglages_lire on public.reglages for select to authenticated using (mon_id() is not null);
create policy reglages_parents on public.reglages for all to authenticated using (est_parent()) with check (est_parent());

-- Les visiteurs non connectés n'ont accès à rien.
revoke all on all tables in schema public from anon;

-- ---------- Fonctions appelées par l'appli ----------
-- Normalise un code (majuscules, sans tirets ni espaces) puis calcule son empreinte.
create function public.empreinte_code(code text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex')
$$;

-- Le carnet existe-t-il déjà ? (pour choisir entre « Créer le carnet » et « J'ai un code »)
create function public.carnet_existe() returns boolean
language sql stable security definer set search_path = public as $$ select exists (select 1 from membres) $$;

-- Le tout premier téléphone crée le carnet : possible une seule fois, quand il n'y a encore personne.
create function public.creer_carnet(enfant jsonb, parents jsonb, moi uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  perform pg_advisory_xact_lock(42);
  if exists (select 1 from membres) then raise exception 'Le carnet existe déjà'; end if;
  insert into enfants (id, prenom, date_naissance, sexe)
    values ((enfant->>'id')::uuid, enfant->>'prenom', (enfant->>'date_naissance')::date, coalesce(enfant->>'sexe', 'M'));
  insert into membres (id, nom_affiche, lien, animal, role)
    select (p->>'id')::uuid, p->>'nom_affiche', p->>'lien', p->>'animal', 'parent' from jsonb_array_elements(parents) p;
  if not exists (select 1 from membres where id = moi and role = 'parent') then raise exception 'Parent inconnu'; end if;
  insert into appareils (user_id, membre_id) values (auth.uid(), moi);
  insert into reglages (id) values (1) on conflict do nothing;
end
$$;

-- Rejoindre le carnet avec un code : rattache ce téléphone au membre et renvoie son identifiant.
create function public.rejoindre(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cible uuid;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select c.membre_id into cible from codes c join membres m on m.id = c.membre_id
    where c.empreinte = empreinte_code(code) and m.retire_le is null;
  if cible is null then raise exception 'Code inconnu'; end if;
  insert into appareils (user_id, membre_id) values (auth.uid(), cible)
    on conflict (user_id) do update set membre_id = excluded.membre_id;
  return cible;
end
$$;

-- Un parent crée (ou remplace) le code d'accès d'un membre. L'appli envoie l'empreinte, jamais le code.
create function public.definir_code(membre uuid, empreinte text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not est_parent() then raise exception 'Réservé aux parents'; end if;
  insert into codes (membre_id, empreinte) values (membre, empreinte)
    on conflict (membre_id) do update set empreinte = excluded.empreinte, cree_le = now();
end
$$;

revoke execute on function public.creer_carnet(jsonb, jsonb, uuid), public.rejoindre(text), public.definir_code(uuid, text), public.carnet_existe() from anon, public;
grant execute on function public.creer_carnet(jsonb, jsonb, uuid), public.rejoindre(text), public.definir_code(uuid, text), public.carnet_existe() to authenticated;
