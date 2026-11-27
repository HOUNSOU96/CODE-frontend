import React, { FormEvent, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/axios";
import { Pencil, Plus, Trash2, X, Save, Loader2 } from "lucide-react";

type Media = {
  id: number;
  media_type: "image" | "video";
  url: string;
  caption?: string | null;
  display_order: number;
};

type Project = {
  id: number;
  titre: string;
  description: string;
  pays: string;
  categorie?: string | null;
  probleme?: string | null;
  solution?: string | null;
  vision?: string | null;
  impact?: string | null;
  medias?: Media[];
};

type Props = {
  projets: Project[];
  onRefresh: () => Promise<void>;
  disabled?: boolean;
};

type Fields = {
  titre: string;
  description: string;
  pays: string;
  categorie: string;
  probleme: string;
  solution: string;
  vision: string;
  impact: string;
};

const emptyFields: Fields = {
  titre: "",
  description: "",
  pays: "",
  categorie: "",
  probleme: "",
  solution: "",
  vision: "",
  impact: "",
};

const fieldLabels: Array<[keyof Fields, string, boolean]> = [
  ["titre", "Titre du projet", true],
  ["description", "Description", true],
  ["pays", "Pays", true],
  ["categorie", "Catégorie", false],
  ["probleme", "Problème identifié", false],
  ["solution", "Solution proposée", false],
  ["vision", "Vision", false],
  ["impact", "Impact attendu", false],
];

const AdminProjetsPanel: React.FC<Props> = ({
  projets,
  onRefresh,
  disabled = false,
}) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [fields, setFields] = useState<Fields>(emptyFields);
  const [files, setFiles] = useState<File[]>([]);
  const [keptIds, setKeptIds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  if (!user?.is_admin) return null;

  const startCreate = () => {
    setEditing(null);
    setFields(emptyFields);
    setFiles([]);
    setKeptIds([]);
    setError("");
    setNotice("");
    setOpen(true);
  };

  const startEdit = (project: Project) => {
    setEditing(project);
    setFields({
      titre: project.titre || "",
      description: project.description || "",
      pays: project.pays || "",
      categorie: project.categorie || "",
      probleme: project.probleme || "",
      solution: project.solution || "",
      vision: project.vision || "",
      impact: project.impact || "",
    });
    setFiles([]);
    setKeptIds((project.medias || []).map((m) => m.id));
    setError("");
    setNotice("");
    setOpen(true);
  };

  const selectFiles = (list: FileList | null) => {
    const selected = Array.from(list || []);
    const existingCount = editing ? keptIds.length : 0;

    if (existingCount + selected.length > 5) {
      setError("Un projet ne peut contenir que 5 médias au maximum.");
      return;
    }

    const invalid = selected.find((file) => {
      const image = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      const video = ["video/mp4", "video/webm", "video/quicktime"];
      if (image.includes(file.type)) return file.size > 8 * 1024 * 1024;
      if (video.includes(file.type)) return file.size > 50 * 1024 * 1024;
      return true;
    });

    if (invalid) {
      setError("Format ou taille invalide : images (8 Mo max), vidéos (50 Mo max).");
      return;
    }

    setError("");
    setFiles(selected);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || busy) return;

    if (!fields.titre.trim() || !fields.description.trim() || !fields.pays.trim()) {
      setError("Le titre, la description et le pays sont obligatoires.");
      return;
    }

    if (keptIds.length + files.length > 5) {
      setError("Maximum 5 médias par projet.");
      return;
    }

    const data = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      data.append(key, value.trim());
    });
    files.forEach((file) => data.append("medias", file));

    setBusy(true);
    setError("");
    setNotice("");

    try {
      if (editing) {
        data.append("conserver_medias", JSON.stringify(keptIds));
        await api.put(`/api/projets/admin/${editing.id}/modifier`, data);
        setNotice("Projet modifié avec succès.");
      } else {
        await api.post("/api/projets/admin/creer", data);
        setNotice("Projet créé et publié avec succès.");
      }

      setOpen(false);
      setEditing(null);
      setFiles([]);
      await onRefresh();
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "L'opération a échoué. Vérifiez votre connexion et vos droits administrateur."
      );
    } finally {
      setBusy(false);
    }
  };

  const removeProject = async (project: Project) => {
    if (disabled || busy) return;

    const confirmed = window.confirm(
      `Supprimer définitivement le projet « ${project.titre} » et ses médias ?`
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await api.delete(`/api/projets/admin/${project.id}`);
      setNotice("Projet supprimé.");
      await onRefresh();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de supprimer ce projet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-10 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-slate-900 p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Espace sécurisé
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
            Administration des projets
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Créer, modifier, gérer les médias ou supprimer les projets publiés.
          </p>
        </div>
        <button
          type="button"
          disabled={disabled || busy}
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          <Plus size={18} /> Nouveau projet
        </button>
      </div>

      {disabled && (
        <p className="mt-4 text-sm text-amber-800 dark:text-amber-300">
          Connectez-vous à Internet pour administrer les projets.
        </p>
      )}

      {notice && <p className="mt-4 rounded-lg bg-green-100 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">{error}</p>}

      <div className="mt-5 space-y-3">
        {projets.map((project) => (
          <div key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-900 dark:text-white">{project.titre}</p>
              <p className="text-xs text-slate-500">{project.pays} · {project.medias?.length || 0} média(s)</p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={disabled || busy} onClick={() => startEdit(project)} className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50">
                <Pencil size={15} /> Modifier
              </button>
              <button type="button" disabled={disabled || busy} onClick={() => removeProject(project)} className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">
                <Trash2 size={15} /> Supprimer
              </button>
            </div>
          </div>
        ))}
        {projets.length === 0 && (
          <p className="py-5 text-center text-sm text-slate-500">Aucun projet publié à administrer.</p>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/60 p-4">
          <div className="mx-auto my-8 max-w-3xl rounded-2xl bg-white dark:bg-slate-900 p-5 md:p-7 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {editing ? "Modifier le projet" : "Créer et publier un projet"}
              </h3>
              <button type="button" disabled={busy} onClick={() => setOpen(false)} aria-label="Fermer" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {fieldLabels.map(([key, label, required]) => (
                <label key={key} className="block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {label}{required ? " *" : ""}
                  </span>
                  {key === "description" || key === "probleme" || key === "solution" || key === "vision" || key === "impact" ? (
                    <textarea
                      value={fields[key]}
                      required={required}
                      rows={key === "description" ? 4 : 3}
                      onChange={(e) => setFields((old) => ({ ...old, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-slate-900 dark:text-white"
                    />
                  ) : (
                    <input
                      value={fields[key]}
                      required={required}
                      onChange={(e) => setFields((old) => ({ ...old, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-slate-900 dark:text-white"
                    />
                  )}
                </label>
              ))}

              {editing && (editing.medias || []).length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-200">Médias existants — décochez ceux à retirer</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(editing.medias || []).map((media) => (
                      <label key={media.id} className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs">
                        <input
                          type="checkbox"
                          checked={keptIds.includes(media.id)}
                          onChange={(e) => setKeptIds((ids) => e.target.checked ? [...ids, media.id] : ids.filter((id) => id !== media.id))}
                        />
                        <span className="truncate">{media.media_type === "video" ? "Vidéo" : "Image"} #{media.id}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Ajouter des images ou vidéos (5 médias maximum au total)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => selectFiles(e.target.files)}
                  className="block w-full text-sm text-slate-700 dark:text-slate-300"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  Images : 8 Mo maximum. Vidéos : 50 Mo maximum.
                </span>
              </label>

              {files.length > 0 && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {files.length} nouveau(x) fichier(s) sélectionné(s).
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-3">
                <button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                  Annuler
                </button>
                <button type="submit" disabled={busy || disabled} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
                  {busy ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                  {editing ? "Enregistrer les modifications" : "Créer et publier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminProjetsPanel;
