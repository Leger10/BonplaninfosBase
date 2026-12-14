-- Fusion des catégories en double dans les filtres (relevé du 14/12/2026)
--   « Ateliers »   (b7dff3f6…) -> « Atelier »   (c5f43bda…)
--   « Pleine Air » (4d44f238…) -> « Plein Air » (ab0397c4…)
-- Les événements sont rattachés à la bonne catégorie, puis le doublon est
-- désactivé (is_active = 0) : rien n'est supprimé, c'est réversible.

-- 1) Aperçu
SELECT id, name, slug, is_active FROM event_categories
WHERE slug IN ('atelier', 'ateliers', 'plein-air', 'pleine-air');

SELECT c.slug, COUNT(e.id) AS nb_evenements
FROM event_categories c LEFT JOIN events e ON e.category_id = c.id
WHERE c.slug IN ('ateliers', 'pleine-air')
GROUP BY c.slug;

-- 2) Rattacher les événements à la catégorie conservée
UPDATE events SET category_id = (SELECT id FROM (SELECT id FROM event_categories WHERE slug = 'atelier') t)
WHERE category_id = (SELECT id FROM (SELECT id FROM event_categories WHERE slug = 'ateliers') t);

UPDATE events SET category_id = (SELECT id FROM (SELECT id FROM event_categories WHERE slug = 'plein-air') t)
WHERE category_id = (SELECT id FROM (SELECT id FROM event_categories WHERE slug = 'pleine-air') t);

-- 3) Masquer les doublons dans les filtres et formulaires
UPDATE event_categories SET is_active = 0
WHERE slug IN ('ateliers', 'pleine-air');
