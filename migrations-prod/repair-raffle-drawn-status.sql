-- Migration corrective : tombolas tirées restées en statut « active ».
--
-- Pourquoi : la RPC conduct_raffle_draw (server/rpc.mjs) marquait le tirage
-- (is_drawn, is_draw_conducted, gagnants) sans passer raffle_events.status à
-- 'completed'. Or l'interface (RaffleDrawSystem.jsx) n'affiche les gagnants que
-- si status = 'completed' : après un tirage réussi, la page restait sur
-- « Prêt à lancer le tirage » et personne ne voyait les résultats. Le correctif
-- applicatif empêche que cela se reproduise ; cette migration répare les
-- tombolas déjà tirées.
--
-- Exécution en production :
--   mysql -h HOTE -u UTILISATEUR -p NOM_BASE < migrations-prod/repair-raffle-drawn-status.sql
-- Ou coller le SQL dans hPanel > phpMyAdmin > SQL.
--
-- Garde-fous : ne touche que les tombolas dont le tirage a réellement eu lieu
-- (is_draw_conducted = 1) et qui ne sont pas déjà 'completed'. Idempotent.

-- 1. Aperçu (à lancer d'abord pour vérifier)
SELECT id, event_id, status, is_drawn, is_draw_conducted, draw_conducted_at
FROM raffle_events
WHERE is_draw_conducted = 1
  AND (status IS NULL OR status <> 'completed');

-- 2. Réparation
UPDATE raffle_events
SET status = 'completed',
    updated_at = CURRENT_TIMESTAMP
WHERE is_draw_conducted = 1
  AND (status IS NULL OR status <> 'completed');
