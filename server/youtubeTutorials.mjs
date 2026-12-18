// server/youtubeTutorials.mjs
// Dernières vidéos de la chaîne YouTube @bonplaninfos, lues dans son flux RSS
// public (pas de clé API). Le flux ne donne que les 15 dernières vidéos : la
// page « Tutos vidéo » les ajoute à sa liste fixe (src/data/tutorials.js),
// pour qu'un nouveau tuto apparaisse dès sa publication sur YouTube.
import { Router } from 'express';

const CHANNEL_ID = 'UCqYMhoGGyZAzFMQ5uvT_oVw';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const TTL_MS = 30 * 60 * 1000; // 30 min
const TIMEOUT_MS = 8000;

let cache = { at: 0, videos: [] };

const decode = (s = '') =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
    .trim();

const pick = (block, re) => {
  const m = block.match(re);
  return m ? decode(m[1]) : '';
};

export function parseFeed(xml) {
  const entries = String(xml || '').split('<entry>').slice(1);
  return entries
    .map((e) => {
      const id = pick(e, /<yt:videoId>([^<]+)<\/yt:videoId>/);
      const link = pick(e, /<link[^>]*href="([^"]+)"/);
      return {
        id,
        title: pick(e, /<title>([^<]*)<\/title>/),
        published: pick(e, /<published>([^<]+)<\/published>/),
        description: pick(e, /<media:description>([\s\S]*?)<\/media:description>/).slice(0, 500),
        short: /\/shorts\//.test(link),
      };
    })
    .filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id));
}

async function fetchFeed() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(FEED_URL, { signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return parseFeed(await r.text());
  } finally {
    clearTimeout(timer);
  }
}

export const youtubeTutorialsRouter = Router();

youtubeTutorialsRouter.get('/', async (req, res) => {
  if (Date.now() - cache.at > TTL_MS) {
    try {
      const videos = await fetchFeed();
      cache = { at: Date.now(), videos };
    } catch (e) {
      // YouTube injoignable : on garde la dernière liste connue (ou vide),
      // la page affiche quand même sa liste fixe.
      console.error('[tutos youtube]', e?.message || e);
      cache.at = Date.now() - TTL_MS + 5 * 60 * 1000; // nouvel essai dans 5 min
    }
  }
  res.set('Cache-Control', 'public, max-age=600');
  res.json({ channel: '@bonplaninfos', videos: cache.videos });
});
