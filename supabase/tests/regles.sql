-- Vérifie les règles d'accès dans une transaction annulée à la fin : rien ne reste dans la base.
begin;

create temp table resultats (cas text, ok boolean) on commit drop;
grant all on resultats to authenticated;

-- Trois téléphones fictifs : un parent, une tante (« prendre des nouvelles »), un grand-père (« garder »), plus un inconnu.
insert into auth.users (id, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a3', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a4', 'authenticated', 'authenticated');

create function pg_temp.etre(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.refuse(sql text) returns boolean language plpgsql as $$
begin
  execute sql;
  return false;
exception when others then
  return true;
end $$;

-- 1. Le parent crée le carnet, puis les codes de la tante et du grand-père.
select pg_temp.etre('00000000-0000-0000-0000-0000000000a1');
select creer_carnet(
  '{"id":"10000000-0000-0000-0000-000000000001","prenom":"Bebe","date_naissance":"2026-03-07","sexe":"M"}',
  '[{"id":"20000000-0000-0000-0000-000000000001","nom_affiche":"Parent","lien":"Parent","animal":"lion"}]',
  '20000000-0000-0000-0000-000000000001');
insert into resultats values ('le carnet ne se crée qu''une fois', pg_temp.refuse($q$select creer_carnet('{"id":"10000000-0000-0000-0000-000000000009","prenom":"X","date_naissance":"2026-01-01"}', '[]', '20000000-0000-0000-0000-000000000001')$q$));
insert into membres (id, nom_affiche, lien, animal, role, parties_visibles, peut_noter) values
  ('20000000-0000-0000-0000-000000000002', 'Tante', 'Tata', 'lapin', 'famille', '{repas,sommeil,croissance,premieres_fois}', false),
  ('20000000-0000-0000-0000-000000000003', 'Grand-pere', 'Papy', 'elephant', 'famille', '{repas,sommeil,couches,sante,croissance,premieres_fois}', true);
select definir_code('20000000-0000-0000-0000-000000000002', empreinte_code('ARCHE-TATA-0000-0001'));
select definir_code('20000000-0000-0000-0000-000000000003', empreinte_code('ARCHE-PAPY-0000-0001'));
insert into evenements (id, enfant_id, type, debut, donnees, auteur_id) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'biberon', now(), '{"ml":180}', '20000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'couche', now(), '{"contenu":"pipi"}', '20000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'sommeil', now(), '{"nuit":false}', '20000000-0000-0000-0000-000000000001');
insert into resultats values ('le parent voit les 3 notes', (select count(*) = 3 from evenements));
reset role;

-- 2. La tante rejoint avec son code (tirets et minuscules acceptés).
select pg_temp.etre('00000000-0000-0000-0000-0000000000a2');
insert into resultats values ('la tante rejoint avec son code', (select rejoindre('arche-tata-0000-0001') = '20000000-0000-0000-0000-000000000002'));
insert into resultats values ('la tante voit le biberon et le dodo, pas la couche', (select count(*) = 2 and bool_and(type <> 'couche') from evenements));
insert into resultats values ('la tante ne peut pas noter', pg_temp.refuse($q$insert into evenements (id, type, debut, auteur_id) values ('30000000-0000-0000-0000-000000000010', 'biberon', now(), '20000000-0000-0000-0000-000000000002')$q$));
insert into resultats values ('la tante ne lit pas les codes', (select pg_temp.refuse('select count(*) from codes') or (select count(*) = 0 from codes)));
insert into resultats values ('la tante ne crée pas de code', pg_temp.refuse($q$select definir_code('20000000-0000-0000-0000-000000000002', 'x')$q$));
with u as (update membres set peut_noter = true where id = '20000000-0000-0000-0000-000000000002' returning 1) insert into resultats select 'la tante ne modifie pas la famille', count(*) = 0 from u;
reset role;

-- 3. Le grand-père garde le bébé.
select pg_temp.etre('00000000-0000-0000-0000-0000000000a3');
select rejoindre('ARCHE-PAPY-0000-0001');
insert into resultats values ('le grand-père note un biberon signé de lui', not pg_temp.refuse($q$insert into evenements (id, type, debut, donnees, auteur_id) values ('30000000-0000-0000-0000-000000000020', 'biberon', now(), '{"ml":150}', '20000000-0000-0000-0000-000000000003')$q$));
insert into resultats values ('pas au nom de quelqu''un d''autre', pg_temp.refuse($q$insert into evenements (id, type, debut, auteur_id) values ('30000000-0000-0000-0000-000000000021', 'biberon', now(), '20000000-0000-0000-0000-000000000001')$q$));
insert into resultats values ('le grand-père ne note pas de tétée', pg_temp.refuse($q$insert into evenements (id, type, debut, auteur_id) values ('30000000-0000-0000-0000-000000000022', 'tetee', now(), '20000000-0000-0000-0000-000000000003')$q$));
insert into resultats values ('le grand-père note un Doliprane', not pg_temp.refuse($q$insert into evenements (id, type, debut, donnees, auteur_id) values ('30000000-0000-0000-0000-000000000023', 'medicament', now(), '{"nom":"Doliprane"}', '20000000-0000-0000-0000-000000000003')$q$));
with u as (update evenements set donnees = '{"ml":1}' where id = '30000000-0000-0000-0000-000000000001' returning 1) insert into resultats select 'il ne modifie pas le biberon du parent', count(*) = 0 from u;
with u as (update evenements set fin = now() where id = '30000000-0000-0000-0000-000000000003' returning 1) insert into resultats select 'il termine le dodo lancé par le parent', count(*) = 1 from u;
reset role;

-- 4. Un téléphone inconnu (connecté, mais sans code) ne voit rien.
select pg_temp.etre('00000000-0000-0000-0000-0000000000a4');
insert into resultats values ('un inconnu ne voit aucune note', (select count(*) = 0 from evenements));
insert into resultats values ('un inconnu ne voit pas la famille', (select count(*) = 0 from membres));
insert into resultats values ('un mauvais code est refusé', pg_temp.refuse($q$select rejoindre('ARCHE-FAUX-0000-0000')$q$));
reset role;

-- 5. Un membre retiré perd l'accès.
update membres set retire_le = now() where id = '20000000-0000-0000-0000-000000000002';
select pg_temp.etre('00000000-0000-0000-0000-0000000000a2');
insert into resultats values ('la tante retirée ne voit plus rien', (select count(*) = 0 from evenements));
reset role;

select cas, ok from resultats order by ok, cas;
rollback;
