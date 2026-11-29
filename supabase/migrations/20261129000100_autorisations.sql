-- Les téléphones connectés peuvent utiliser les tables ; les règles d'accès (RLS) filtrent ensuite ligne par ligne.
-- La table « codes » reste fermée : on n'y accède que par les fonctions rejoindre() et definir_code().
grant usage on schema public to authenticated;
grant select, insert, update on public.enfants to authenticated;
grant select, insert, update on public.membres to authenticated;
grant select on public.appareils to authenticated;
grant select, insert, update on public.evenements to authenticated;
grant select, insert, update on public.reglages to authenticated;
revoke all on public.codes from anon, authenticated;
