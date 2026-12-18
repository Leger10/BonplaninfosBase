// Onglet Admin « Tutos vidéo » : ce que montre la page publique /tutos.
// - Ajouter une vidéo en collant son lien YouTube (titre et format remplis seuls)
// - Charger les dernières vidéos de la chaîne et les ajouter en un toucher
// - Corriger un titre ou une catégorie, masquer ou réafficher une vidéo
// Tout est enregistré dans la table tutorial_videos (voir src/data/tutorials.js).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Plus,
  Eye,
  EyeOff,
  Pencil,
  Save,
  X,
  Trash2,
  Youtube,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/customSupabaseClient";
import { useAuth } from "@/contexts/SupabaseAuthContext";
import {
  TUTORIAL_CATEGORIES,
  YOUTUBE_CHANNEL_URL,
  mergeTutorials,
  parseYoutubeId,
  guessCategory,
} from "@/data/tutorials";

const CATS = TUTORIAL_CATEGORIES.filter((c) => c.id !== "all");
const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const watchUrl = (v) =>
  v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
const SOURCE_LABEL = { admin: "Ajoutée ici", liste: "Liste de départ", chaine: "Auto (chaîne)" };
const iso = (d) => {
  const t = d ? new Date(d) : null;
  return t && !Number.isNaN(t.getTime()) ? t.toISOString() : null;
};

function CategorySelect({ value, onChange, disabled }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="h-9 rounded-md border border-input bg-background px-2 text-sm"
    >
      {CATS.map((c) => (
        <option key={c.id} value={c.id}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

export default function TutorialVideosTab() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [remote, setRemote] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tableError, setTableError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // Formulaire d'ajout
  const [link, setLink] = useState("");
  const [info, setInfo] = useState(null); // { id, title, short, published }
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftCat, setDraftCat] = useState("decouvrir");

  // Modification en ligne
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCat, setEditCat] = useState("decouvrir");

  const [showChannel, setShowChannel] = useState(false);

  const loadRows = useCallback(async () => {
    const { data, error } = await supabase
      .from("tutorial_videos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      setTableError(error.message || "Table indisponible");
      return;
    }
    setTableError("");
    setRows(Array.isArray(data) ? data : []);
  }, []);

  const loadRemote = useCallback(async () => {
    try {
      const r = await fetch("/api/tutorials/youtube");
      const d = r.ok ? await r.json() : { videos: [] };
      setRemote(Array.isArray(d?.videos) ? d.videos : []);
    } catch {
      setRemote([]);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadRows(), loadRemote()]).finally(() => setLoading(false));
  }, [loadRows, loadRemote]);

  const all = useMemo(
    () => mergeTutorials({ db: rows, remote, includeHidden: true }),
    [rows, remote],
  );
  const byId = useMemo(() => new Map(all.map((v) => [v.id, v])), [all]);

  // Écrit la ligne de la vidéo : mise à jour si elle existe, création sinon.
  const saveRow = async (video, patch) => {
    const row = rows.find((r) => r.youtube_id === video.id);
    if (row) {
      const { error } = await supabase
        .from("tutorial_videos")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", row.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("tutorial_videos").insert({
        youtube_id: video.id,
        title: video.title,
        category: video.category || guessCategory(video.title),
        is_short: !!video.short,
        is_visible: true,
        published_at: iso(video.published) || new Date().toISOString(),
        created_by: user?.id || null,
        ...patch,
      });
      if (error) throw error;
    }
    await loadRows();
  };

  const run = async (id, fn, okTitle) => {
    setBusyId(id);
    try {
      await fn();
      if (okTitle) toast({ title: okTitle, className: "bg-green-600 text-white" });
    } catch (e) {
      toast({
        title: "Erreur",
        description: e?.message || "Action impossible",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  // --- Ajout par lien -------------------------------------------------------
  const lookup = async (value) => {
    setLink(value);
    setInfo(null);
    setInfoError("");
    const id = parseYoutubeId(value);
    if (!value.trim()) return;
    if (!id) {
      setInfoError("Lien YouTube non reconnu.");
      return;
    }
    setInfoLoading(true);
    try {
      const r = await fetch(`/api/tutorials/youtube/info/${id}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error || "Vidéo introuvable");
      const short = d.short || /\/shorts\//.test(value);
      setInfo({ id, title: d.title || "", short, published: d.published || null });
      setDraftTitle(d.title || "");
      setDraftCat(guessCategory(d.title || ""));
    } catch (e) {
      // YouTube injoignable : on laisse saisir le titre à la main.
      setInfo({ id, title: "", short: /\/shorts\//.test(value), published: null });
      setDraftTitle("");
      setInfoError(`${e.message}. Saisissez le titre vous-même.`);
    } finally {
      setInfoLoading(false);
    }
  };

  const addFromLink = () =>
    run(
      info.id,
      async () => {
        const title = draftTitle.trim();
        if (!title) throw new Error("Donnez un titre à la vidéo.");
        await saveRow(
          { id: info.id, title, category: draftCat, short: info.short, published: info.published },
          { title, category: draftCat, is_visible: true },
        );
        setLink("");
        setInfo(null);
        setDraftTitle("");
        setInfoError("");
      },
      "Vidéo ajoutée à la page Tutos vidéo",
    );

  const existing = info ? byId.get(info.id) : null;

  // --- Liste ---------------------------------------------------------------
  const startEdit = (v) => {
    setEditId(v.id);
    setEditTitle(v.title);
    setEditCat(v.category);
  };

  const saveEdit = (v) =>
    run(
      v.id,
      async () => {
        const title = editTitle.trim();
        if (!title) throw new Error("Le titre ne peut pas être vide.");
        await saveRow(v, { title, category: editCat });
        setEditId(null);
      },
      "Vidéo mise à jour",
    );

  const toggleHidden = (v) =>
    run(
      v.id,
      () => saveRow(v, { is_visible: v.hidden }),
      v.hidden ? "Vidéo réaffichée" : "Vidéo masquée de la page",
    );

  const remove = (v) => {
    if (!window.confirm(`Retirer « ${v.title} » de la page Tutos vidéo ?`)) return;
    run(
      v.id,
      async () => {
        const { error } = await supabase.from("tutorial_videos").delete().eq("id", v.row.id);
        if (error) throw error;
        await loadRows();
      },
      "Vidéo retirée",
    );
  };

  const shownCount = all.filter((v) => !v.hidden).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Chargement…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            <span>Ajouter une vidéo à la page Tutos vidéo</span>
            <a
              href="/tutos"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-normal text-primary inline-flex items-center gap-1"
            >
              Voir la page <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {tableError && (
            <p className="text-sm text-red-500">
              La table des tutos n'est pas encore prête ({tableError}). Elle est créée au
              démarrage du serveur après le déploiement.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Après avoir publié sur YouTube, touchez « Partager » puis « Copier le lien », et collez-le
            ici. Le titre et le format se remplissent tout seuls.
          </p>
          <Input
            value={link}
            onChange={(e) => lookup(e.target.value)}
            placeholder="https://youtube.com/shorts/… ou https://youtu.be/…"
          />
          {infoLoading && (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Recherche de la vidéo…
            </p>
          )}
          {infoError && <p className="text-sm text-amber-500">{infoError}</p>}
          {info && (
            <div className="flex flex-col sm:flex-row gap-3 rounded-lg border p-3">
              <img
                src={thumb(info.id)}
                alt=""
                className="w-full sm:w-48 aspect-video object-cover rounded-md bg-black shrink-0"
              />
              <div className="flex-1 space-y-2 min-w-0">
                <Input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Titre affiché sur la page"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <CategorySelect value={draftCat} onChange={setDraftCat} />
                  {info.short && <Badge variant="outline">Short</Badge>}
                  {existing && !existing.hidden && (
                    <Badge variant="outline">Déjà sur la page</Badge>
                  )}
                  {existing?.hidden && <Badge variant="outline">Masquée</Badge>}
                </div>
                <Button onClick={addFromLink} disabled={busyId === info.id || !draftTitle.trim()}>
                  {busyId === info.id ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  {existing ? "Enregistrer sur la page" : "Ajouter à la page"}
                </Button>
              </div>
            </div>
          )}
          <div className="pt-2 border-t flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowChannel((s) => !s);
                loadRemote();
              }}
            >
              <Youtube className="w-4 h-4 mr-2 text-red-500" />
              {showChannel ? "Fermer la liste de la chaîne" : "Charger depuis ma chaîne"}
            </Button>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground px-2"
            >
              Ouvrir la chaîne <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          {showChannel && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Les 15 dernières vidéos de la chaîne. Les vidéos publiées à partir du 17/12/2026
                apparaissent déjà toutes seules ; ajoutez les autres si ce sont des tutos, masquez
                celles qui n'en sont pas.
              </p>
              {remote.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  La chaîne ne répond pas pour le moment, réessayez plus tard.
                </p>
              )}
              {remote.map((r) => {
                const v = byId.get(r.id);
                const status = !v ? "absent" : v.hidden ? "hidden" : "shown";
                const base = v || {
                  id: r.id,
                  title: r.title,
                  short: r.short,
                  published: r.published,
                  category: guessCategory(r.title),
                };
                return (
                  <div key={r.id} className="flex items-center gap-3 rounded-lg border p-2">
                    <img
                      src={thumb(r.id)}
                      alt=""
                      className="w-24 aspect-video object-cover rounded bg-black shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-2">{r.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {status === "shown"
                          ? "Sur la page"
                          : status === "hidden"
                            ? "Masquée"
                            : "Pas sur la page"}
                      </p>
                    </div>
                    {status === "shown" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleHidden(v)}
                        disabled={busyId === r.id}
                        title="Masquer de la page"
                      >
                        <EyeOff className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() =>
                          run(
                            r.id,
                            () => saveRow(base, { is_visible: true }),
                            "Vidéo ajoutée à la page",
                          )
                        }
                        disabled={busyId === r.id}
                      >
                        {busyId === r.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Plus className="w-4 h-4 mr-1" />
                            Ajouter
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Vidéos de la page ({shownCount} affichée{shownCount > 1 ? "s" : ""})
            </span>
            <Button size="sm" variant="ghost" onClick={() => { loadRows(); loadRemote(); }}>
              <RefreshCw className="w-4 h-4 mr-1" /> Actualiser
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {all.map((v) => {
            const editing = editId === v.id;
            const busy = busyId === v.id;
            return (
              <div
                key={v.id}
                className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border p-2 ${v.hidden ? "opacity-60" : ""}`}
              >
                <a
                  href={watchUrl(v)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0"
                  title="Voir sur YouTube"
                >
                  <img
                    src={thumb(v.id)}
                    alt=""
                    className="w-full sm:w-32 aspect-video object-cover rounded bg-black"
                  />
                </a>
                <div className="flex-1 min-w-0 space-y-1">
                  {editing ? (
                    <>
                      <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                      <CategorySelect value={editCat} onChange={setEditCat} />
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium line-clamp-2">{v.title}</p>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-[10px]">
                          {CATS.find((c) => c.id === v.category)?.label || v.category}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {SOURCE_LABEL[v.source]}
                        </Badge>
                        {v.short && (
                          <Badge variant="outline" className="text-[10px]">
                            Short
                          </Badge>
                        )}
                        {v.hidden && (
                          <Badge variant="outline" className="text-[10px] text-amber-500">
                            Masquée
                          </Badge>
                        )}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex gap-1 shrink-0 justify-end">
                  {editing ? (
                    <>
                      <Button size="sm" onClick={() => saveEdit(v)} disabled={busy} title="Enregistrer">
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditId(null)} disabled={busy} title="Annuler">
                        <X className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => startEdit(v)} disabled={busy} title="Modifier le titre ou la catégorie">
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleHidden(v)}
                        disabled={busy}
                        title={v.hidden ? "Réafficher sur la page" : "Masquer de la page"}
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : v.hidden ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </Button>
                      {v.source === "admin" && v.row && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-500"
                          onClick={() => remove(v)}
                          disabled={busy}
                          title="Retirer de la page"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
