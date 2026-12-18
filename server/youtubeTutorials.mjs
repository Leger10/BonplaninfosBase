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

// Titre et format d'une vidéo à partir de son identifiant (formulaire
// d'ajout de l'onglet Admin « Tutos vidéo »). oEmbed : public, sans clé.
youtubeTutorialsRouter.get('/info/:id', async (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return res.status(400).json({ error: 'Identifiant YouTube invalide' });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`;
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) return res.status(404).json({ error: 'Vidéo introuvable ou privée' });
    const d = await r.json();
    // Short ou non : oEmbed interrogé avec le lien /shorts/ renvoie un format
    // portrait (hauteur > largeur) seulement pour un vrai Short. (Le test de
    // redirection de youtube.com/shorts/ échoue depuis le serveur, qui reçoit
    // la page de consentement de YouTube.)
    let short = false;
    try {
      const s = await fetch(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/shorts/' + id)}`,
        { signal: ctrl.signal },
      );
      if (s.ok) {
        const o = await s.json();
        short = Number(o.height) > Number(o.width);
      }
    } catch {
      short = false;
    }
    if (!cache.videos.length) {
      try {
        cache = { at: Date.now(), videos: await fetchFeed() };
      } catch {
        // date inconnue : le formulaire prendra la date du jour
      }
    }
    const fromFeed = cache.videos.find((v) => v.id === id);
    res.json({
      id,
      title: d.title || '',
      short,
      published: fromFeed?.published || null,
    });
  } catch (e) {
    res.status(502).json({ error: 'YouTube ne répond pas, réessayez' });
  } finally {
    clearTimeout(timer);
  }
});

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
