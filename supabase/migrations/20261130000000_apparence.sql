-- L'apparence choisie pour le dessin du bébé (peau, cheveux, yeux, pyjama), partagée entre les téléphones.
alter table public.enfants add column if not exists apparence jsonb;
