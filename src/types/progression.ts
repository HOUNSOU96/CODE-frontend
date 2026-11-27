export interface ApprenantProgression {
  [key: string]: unknown;
}

export interface VideoData {
  id?: string;
  titre?: string;
  niveau: string;
  serie?: string;
  mois?: string[];
  videoUrl?: string;
  notions: string[];
  prerequis?: string[];
  questions?: Array<Record<string, unknown>>;
  enseignant?: string;
  matiere?: string;
}
