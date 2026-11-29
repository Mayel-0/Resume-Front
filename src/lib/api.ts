import type { ApiEndpoint, ApiEndpoints } from "../models";

export const API_URL = import.meta.env.VITE_API_URL;

// Fichiers servis par le back (/images, /documents…)
export const assetUrl = (path: string | null | undefined): string | undefined =>
  path ? `${API_URL}${path}` : undefined;

export const CV_URL = `${API_URL}/documents/Cv_Mael_llado.pdf`;
export const CV_FILENAME = "CV_Mael_Llado.pdf";

// Réponse HTTP en échec : garde le statut pour distinguer 404 et panne serveur
export class ApiRequestError extends Error {
  constructor(readonly status: number, readonly endpoint: string) {
    super(`Erreur ${status} sur ${endpoint}`);
  }
}

// Cache mémoire : une seule requête par endpoint, partagée entre les pages.
const pending = new Map<ApiEndpoint, Promise<unknown>>();
const resolved: Partial<ApiEndpoints> = {};

// Avancement des requêtes réseau : le chargement « Le tracé » avance à ce rythme
export interface LoadStats {
  requested: number;
  settled: number;
  failed: number;
}
let stats: LoadStats = { requested: 0, settled: 0, failed: 0 };
const listeners = new Set<() => void>();

export const getLoadStats = (): LoadStats => stats;

export function onLoadChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const track = (next: Partial<LoadStats>): void => {
  stats = { ...stats, ...next };
  listeners.forEach((listener) => listener());
};

export const getCached = <E extends ApiEndpoint>(endpoint: E): ApiEndpoints[E] | undefined =>
  resolved[endpoint];

export function fetchApi<E extends ApiEndpoint>(endpoint: E): Promise<ApiEndpoints[E]> {
  // Seul fetchApi écrit dans `pending`, toujours avec la promesse de
  // l'endpoint qui sert de clé : la conversion de type est donc sûre.
  const cached = pending.get(endpoint) as Promise<ApiEndpoints[E]> | undefined;
  if (cached) return cached;

  track({ requested: stats.requested + 1 });
  const request = fetch(`${API_URL}${endpoint}`)
    .then((res) => {
      if (!res.ok) throw new ApiRequestError(res.status, endpoint);
      // Le contrat avec le back est porté par les modèles : la réponse
      // n'est pas revalidée côté navigateur.
      return res.json() as Promise<ApiEndpoints[E]>;
    })
    .then((data) => {
      resolved[endpoint] = data;
      track({ settled: stats.settled + 1 });
      return data;
    })
    .catch((error: unknown) => {
      // On ne garde pas un échec en cache : la prochaine visite réessaie
      pending.delete(endpoint);
      track({ settled: stats.settled + 1, failed: stats.failed + 1 });
      throw error;
    });

  pending.set(endpoint, request);
  return request;
}
