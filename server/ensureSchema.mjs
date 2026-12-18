// server/ensureSchema.mjs
// Tables ajoutees apres la mise en production, creees au demarrage du serveur.
//
// Pourquoi : le deploiement Hostinger lance `prisma generate` et le build
// Vite, mais n'applique aucun changement a la base. Une table declaree dans
// schema.prisma mais absente en base fait tomber toutes ses routes en
// erreur 500 (cas de organizer_scan_agents : « Equipe de scan »
// inutilisable). Chaque instruction est idempotente (IF NOT EXISTS) et une
// erreur ici n'empeche jamais le serveur de demarrer.
import { getDb } from './db.mjs';

const STATEMENTS = [
  ['organizer_scan_agents', `
CREATE TABLE IF NOT EXISTS \`organizer_scan_agents\` (
  \`id\` char(36) NOT NULL,
  \`organizer_id\` char(36) NOT NULL,
  \`user_id\` char(36) NOT NULL,
  \`granted_by\` char(36) DEFAULT NULL,
  \`is_active\` tinyint(1) DEFAULT 1,
  \`created_at\` datetime(0) DEFAULT CURRENT_TIMESTAMP,
  \`last_scanned_at\` datetime(0) DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uniq_scan_agent\` (\`organizer_id\`, \`user_id\`),
  KEY \`idx_scan_agent_user\` (\`user_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`],
  ['tutorial_videos', `
CREATE TABLE IF NOT EXISTS \`tutorial_videos\` (
  \`id\` char(36) NOT NULL,
  \`youtube_id\` varchar(20) NOT NULL,
  \`title\` text NOT NULL,
  \`category\` varchar(30) DEFAULT 'decouvrir',
  \`is_short\` tinyint(1) DEFAULT 0,
  \`is_visible\` tinyint(1) DEFAULT 1,
  \`published_at\` datetime(0) DEFAULT NULL,
  \`created_by\` char(36) DEFAULT NULL,
  \`created_at\` datetime(0) DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` datetime(0) DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uniq_tutorial_youtube_id\` (\`youtube_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`],
];

export async function ensureSchema() {
  const db = getDb();
  for (const [name, sql] of STATEMENTS) {
    try {
      await db.$executeRawUnsafe(sql);
      console.log(`[schema] ${name} : OK`);
    } catch (e) {
      console.error(`[schema] ${name} :`, e?.message?.trim().split('\n').pop());
    }
  }
}
