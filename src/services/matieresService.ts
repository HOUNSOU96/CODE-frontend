import api from "@/utils/axios";

export type TypeElementCatalogue =
  | "categorie"
  | "matiere"
  | "activite"
  | "domaine"
  | "sous_domaine";

export interface ElementCatalogue {
  id: string;
  label: string;
  categorie: string;
  type: TypeElementCatalogue;
  parent_id: string | null;
  aliases: string[];
  active: boolean;
}

interface ReponseCatalogue {
  success: boolean;
  total: number;
  matieres: ElementCatalogue[];
}

interface OptionsCatalogue {
  type?: TypeElementCatalogue;
  categorie?: string;
  parent_id?: string;
  active?: boolean | null;
}

export const listerElementsCatalogue = async (
  options: OptionsCatalogue = {}
): Promise<ElementCatalogue[]> => {
  const params: Record<string, string | boolean> = {};

  if (options.type) params.type = options.type;
  if (options.categorie) params.categorie = options.categorie;
  if (options.parent_id) params.parent_id = options.parent_id;

  if (options.active !== null && options.active !== undefined) {
    params.active = options.active;
  }

  const response = await api.get<ReponseCatalogue>("/api/matieres", {
    params,
  });

  if (!response.data?.success || !Array.isArray(response.data.matieres)) {
    throw new Error("Réponse invalide du catalogue des matières.");
  }

  return response.data.matieres;
};

export const listerMatieres = () =>
  listerElementsCatalogue({ type: "matiere" });

export const listerActivites = (parentId: string) =>
  listerElementsCatalogue({
    type: "activite",
    parent_id: parentId,
  });

export const listerDomaines = (parentId?: string) =>
  listerElementsCatalogue({
    type: "domaine",
    ...(parentId ? { parent_id: parentId } : {}),
  });

export const listerSousDomaines = (parentId?: string) =>
  listerElementsCatalogue({
    type: "sous_domaine",
    ...(parentId ? { parent_id: parentId } : {}),
  });

export const listerCategories = () =>
  listerElementsCatalogue({ type: "categorie" });

export const trouverElementCatalogue = async (
  identifiant: string
): Promise<ElementCatalogue> => {
  const response = await api.get<{
    success: boolean;
    matiere: ElementCatalogue;
  }>(`/api/matieres/${encodeURIComponent(identifiant)}`);

  if (!response.data?.success || !response.data.matiere) {
    throw new Error(`Élément introuvable : ${identifiant}`);
  }

  return response.data.matiere;
};
