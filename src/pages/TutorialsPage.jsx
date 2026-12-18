import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Helmet } from "react-helmet-async";
import { Play, Search, X, ExternalLink, Youtube, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TUTORIALS,
  TUTORIAL_CATEGORIES,
  AUTO_FROM,
  YOUTUBE_CHANNEL_URL,
  guessCategory,
} from "@/data/tutorials";

const NEW_DAYS = 14;
const thumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const watchUrl = (v) =>
  v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;

const fmtDate = (d) => {
  if (!d) return "";
  const date = new Date(d);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
};

const isNew = (d) => {
  if (!d) return false;
  const t = new Date(d).getTime();
  return Number.isFinite(t) && Date.now() - t < NEW_DAYS * 86400000;
};

// Liste fixe + vidéos récentes de la chaîne (titre et date venant de YouTube).
function mergeVideos(remote) {
  const byId = new Map(TUTORIALS.map((v) => [v.id, { ...v }]));
  const fresh = [];
  for (const r of remote) {
    if (byId.has(r.id)) {
      const v = byId.get(r.id);
      v.published = v.published || r.published;
      continue;
    }
    if (!r.published || r.published.slice(0, 10) < AUTO_FROM) continue;
    fresh.push({
      id: r.id,
      title: r.title,
      short: !!r.short,
      published: r.published,
      category: guessCategory(r.title),
    });
  }
  fresh.sort((a, b) => String(b.published).localeCompare(String(a.published)));
  return [...fresh, ...byId.values()];
}

function PlayerModal({ video, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
    >
      <div
        className={`w-full ${video.short ? "max-w-[min(420px,calc((100vh-170px)*9/16))]" : "max-w-4xl"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <p className="text-white font-semibold text-sm md:text-base leading-snug line-clamp-2">
            {video.title}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full bg-white/10 hover:bg-white/20 text-white p-2"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div
          className={`relative w-full overflow-hidden rounded-xl bg-black ${video.short ? "aspect-[9/16]" : "aspect-video"}`}
        >
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1`}
            title={video.title}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <div className="flex justify-center mt-3">
          <a
            href={watchUrl(video)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white"
          >
            <ExternalLink className="w-4 h-4" />
            Ouvrir sur YouTube
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function VideoCard({ video, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(video)}
      className="group text-left rounded-xl overflow-hidden bg-card border border-border hover:border-primary/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="relative aspect-video bg-black overflow-hidden">
        <img
          src={thumb(video.id)}
          alt=""
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-red-600/90 group-hover:bg-red-600 p-3 shadow-lg">
            <Play className="w-6 h-6 text-white fill-white" />
          </span>
        </span>
        <span className="absolute top-2 left-2 flex gap-1">
          {isNew(video.published) && (
            <span className="rounded-md bg-amber-400 text-black text-[11px] font-bold px-1.5 py-0.5">
              Nouveau
            </span>
          )}
          {video.short && (
            <span className="rounded-md bg-black/70 text-white text-[11px] font-semibold px-1.5 py-0.5">
              Short
            </span>
          )}
        </span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold leading-snug line-clamp-2">{video.title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {TUTORIAL_CATEGORIES.find((c) => c.id === video.category)?.label}
          {video.published ? ` · ${fmtDate(video.published)}` : ""}
        </p>
      </div>
    </button>
  );
}

export default function TutorialsPage() {
  const [remote, setRemote] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState(null);
  const closePlayer = useCallback(() => setPlaying(null), []);

  useEffect(() => {
    let alive = true;
    fetch("/api/tutorials/youtube")
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) => alive && setRemote(Array.isArray(d?.videos) ? d.videos : []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const videos = useMemo(() => mergeVideos(remote), [remote]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter(
      (v) =>
        (category === "all" || v.category === category) &&
        (!q || v.title.toLowerCase().includes(q)),
    );
  }, [videos, category, query]);

  return (
    <>
      <Helmet>
        <title>Tutos vidéo - BonPlanInfos</title>
        <meta
          name="description"
          content="Tous les tutos vidéo BonPlanInfos : acheter un ticket, voter, recharger son compte, créer et gérer son événement. À regarder directement dans l'application."
        />
      </Helmet>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-primary font-heading">
            Tutos vidéo
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            Apprends à utiliser BonPlanInfos en quelques minutes. Touche une vidéo pour la regarder
            ici, sans quitter l'application.
          </p>
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-4 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2"
          >
            <Youtube className="w-4 h-4" />
            Notre chaîne YouTube
          </a>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between mb-6">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {TUTORIAL_CATEGORIES.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant={category === c.id ? "default" : "outline"}
                className="rounded-full whitespace-nowrap shrink-0"
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </Button>
            ))}
          </div>
          <div className="relative md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un tuto"
              className="pl-9"
            />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="text-center text-muted-foreground py-16">
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            ) : (
              "Aucun tuto ne correspond à ta recherche."
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {shown.map((v) => (
              <VideoCard key={v.id} video={v} onOpen={setPlaying} />
            ))}
          </div>
        )}
      </div>
      {playing && <PlayerModal video={playing} onClose={closePlayer} />}
    </>
  );
}
