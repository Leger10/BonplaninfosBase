// Tutos vidéo affichés sur la page publique /tutos.
//
// Trois sources (mergeTutorials) :
// 0. La table tutorial_videos, gérée dans l'onglet Admin « Tutos vidéo » :
//    vidéos ajoutées à la main, titres et catégories corrigés, vidéos masquées.
//    Elle l'emporte sur les deux autres.
// 1. Cette liste fixe : les vidéos déjà sur la chaîne YouTube @bonplaninfos
//    qui parlent de BonPlanInfos (la chaîne contient aussi d'autres vidéos).
// 2. Le flux de la chaîne (/api/tutorials/youtube) : toute vidéo publiée à
//    partir de AUTO_FROM est ajoutée automatiquement, sans toucher au code.
//    Le flux ne donne que les 15 dernières vidéos : pour qu'un tuto reste
//    affiché au-delà, ajoutez-le ici (id = les 11 caractères après « v= »
//    ou « /shorts/ » dans le lien YouTube).
//
// category : "decouvrir" | "participant" | "organisateur"

export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@bonplaninfos";

export const AUTO_FROM = "2026-12-17";

export const TUTORIAL_CATEGORIES = [
  { id: "all", label: "Tous" },
  { id: "decouvrir", label: "Découvrir" },
  { id: "participant", label: "Participer et payer" },
  { id: "organisateur", label: "Organiser" },
];

export const TUTORIALS = [
  { id: "stuKFM1j00M", title: "BonPlanInfos : connecter les événements de l'Afrique (billetterie, hôtesses, contrôle des accès)", category: "decouvrir", short: true, published: "2026-12-16" },
  { id: "RAJeau4XpVM", title: "Présentation de BonPlanInfos", category: "decouvrir", short: true, published: "2026-12-16" },
  { id: "qO6CxJmttrU", title: "BonPlanInfos au Festival 24H au Village : billetterie QR code, hôtesses et contrôle des accès", category: "decouvrir", short: true, published: "2026-08-05" },
  { id: "bKetchwV3s0", title: "La solution pour organiser concours en ligne, ventes de tickets et tirages au sort", category: "decouvrir", short: true },
  { id: "kRNA0ik9EGk", title: "Comment s'inscrire sur BonPlanInfos", category: "participant", short: true },
  { id: "GDzmZNcAdO8", title: "Recharger son compte pour organiser ses événements en toute tranquillité", category: "organisateur", short: true, published: "2026-04-29" },
  { id: "U2WGVAIZ52Q", title: "Recharger son compte et payer ses tickets", category: "participant", short: true, published: "2026-04-28" },
  { id: "ruCVdYVvQiI", title: "Recharger son compte et payer ses tickets (suite)", category: "participant", short: true, published: "2026-04-28" },
  { id: "q5VYidxG5sQ", title: "Organiser son concert ou sa kermesse en ligne", category: "organisateur", short: true, published: "2026-04-03" },
  { id: "RlKSALFhZcQ", title: "Acheter ses tickets de concert avec un code promo", category: "participant", short: true, published: "2026-04-03" },
  { id: "hJK9tWzk0ss", title: "Déposer de l'argent sur son compte puis acheter ses tickets", category: "participant", short: true, published: "2026-04-03" },
  { id: "a8i_6GQTCZM", title: "Acheter des tickets avec un code promo (suite)", category: "participant", short: true, published: "2026-04-03" },
  { id: "aLsQ6O15eo0", title: "Acheter un ticket sur BonPlanInfos (suite)", category: "participant", short: true, published: "2026-04-03" },
  { id: "eU9IKrW-3Io", title: "Payer ses tickets sur bonplaninfos.net (suite)", category: "participant", short: true, published: "2026-04-03" },
  { id: "4WKuP6oD39g", title: "Créer son code promo et vendre ses tickets en ligne", category: "organisateur", short: true },
];

// Rangement automatique d'une nouvelle vidéo d'après son titre.
export function guessCategory(title = "") {
  const t = title.toLowerCase();
  if (/organis|créer|crée|vend|stand|scan|agent|hôtesse|candidat|retrait|tirage|tombola|billetterie|contr[ôo]le|promotion|boost/.test(t)) return "organisateur";
  if (/achet|pay|recharg|vote|voter|ticket|billet|portefeuille|install|inscri|parrain|coupon|classement/.test(t)) return "participant";
  return "decouvrir";
}

// Identifiant YouTube (11 caractères) d'un lien : watch?v=, youtu.be/,
// /shorts/, /embed/, /live/ — ou l'identifiant seul.
export function parseYoutubeId(input = "") {
  const s = String(input).trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

// Liste affichée = table Admin + liste fixe + vidéos récentes de la chaîne.
//   db     : lignes de tutorial_videos
//   remote : vidéos du flux de la chaîne (/api/tutorials/youtube)
//   includeHidden : garder les vidéos masquées (onglet Admin), avec hidden: true
// Chaque élément : { id, title, category, short, published, source, hidden, row }
//   source : "admin" (ajoutée à la main) | "liste" | "chaine"
export function mergeTutorials({ db = [], remote = [], includeHidden = false } = {}) {
  const rows = new Map(db.filter((r) => r?.youtube_id).map((r) => [r.youtube_id, r]));
  const feed = new Map(remote.map((r) => [r.id, r]));
  const out = new Map();

  const put = (base, source) => {
    const row = rows.get(base.id);
    const item = {
      id: base.id,
      title: row?.title || base.title,
      category: row?.category || base.category || guessCategory(base.title),
      short: row ? !!row.is_short : !!base.short,
      published: row?.published_at || base.published || feed.get(base.id)?.published || null,
      source,
      hidden: row ? row.is_visible === false || row.is_visible === 0 : false,
      row: row || null,
    };
    out.set(base.id, item);
  };

  for (const v of TUTORIALS) put(v, "liste");
  for (const r of remote) {
    if (out.has(r.id)) continue;
    if (!rows.has(r.id) && day(r.published) < AUTO_FROM) continue;
    put({ id: r.id, title: r.title, short: r.short, published: r.published }, "chaine");
  }
  for (const r of rows.values()) {
    if (out.has(r.youtube_id)) continue;
    put({ id: r.youtube_id, title: r.title, short: r.is_short, published: r.published_at }, "admin");
  }

  return [...out.values()]
    .filter((v) => includeHidden || !v.hidden)
    .sort((a, b) => {
      if (!a.published && !b.published) return 0;
      if (!a.published) return 1;
      if (!b.published) return -1;
      return String(b.published).localeCompare(String(a.published));
    });
}
