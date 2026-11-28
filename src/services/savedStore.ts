// "Mis APIs" sobre localStorage (o solo en memoria si no está disponible). Sin React: lo conecta el hook useSavedApis
import { MAX_SAVED, STORAGE_KEY, SavedApi, SavedShape, cleanName, makeId, normalizeUrl, parseSaved, suggestName } from "./savedApis";

// Lista vacia fija: el servidor y el primer pintado deben devolver siempre la misma referencia
const EMPTY: SavedApi[] = [];

let cache: SavedApi[] = EMPTY;
let lastRaw: string | null | undefined; // último texto leído de localStorage, para detectar cambios
let memoryOnly = false; // true si no se pudo escribir en localStorage y se guarda solo en memoria
const listeners = new Set<() => void>();

function storage(): Storage | null {
    try {
        return typeof window !== "undefined" ? window.localStorage : null;
    } catch {
        return null;
    }
}

function emit() {
    listeners.forEach((l) => l());
}

// Debe devolver la misma referencia mientras lo guardado no cambia (lo exige useSyncExternalStore)
export function getSnapshot(): SavedApi[] {
    if (memoryOnly) return cache;
    const st = storage();
    if (!st) return cache;
    let raw: string | null;
    try {
        raw = st.getItem(STORAGE_KEY);
    } catch {
        return cache;
    }
    if (raw !== lastRaw) {
        lastRaw = raw;
        cache = parseSaved(raw);
    }
    return cache;
}

export const getServerSnapshot = (): SavedApi[] => EMPTY;

export function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    // Cambios hechos desde otra pestaña
    const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
}

// Guarda la lista (en localStorage o, si no se puede, en memoria) y avisa a los componentes
function commit(next: SavedApi[]) {
    cache = next;
    const st = storage();
    if (st) {
        try {
            const json = JSON.stringify(next);
            st.setItem(STORAGE_KEY, json);
            lastRaw = json;
            memoryOnly = false;
        } catch {
            memoryOnly = true;
        }
    } else {
        memoryOnly = true;
    }
    emit();
}

export type AddResult =
    | { ok: true; item: SavedApi; created: boolean }
    | { ok: false; reason: "invalid-url" | "limit" };

// Guarda una API, si la URL ya estaba guardada, devuelve la existente sin duplicarla
export function addApi(rawUrl: string, opts: { name?: string; hint?: string | null; shape?: SavedShape } = {}): AddResult {
    const url = normalizeUrl(rawUrl);
    if (!url) return { ok: false, reason: "invalid-url" };

    const current = getSnapshot();
    const existing = current.find((a) => a.url === url);
    if (existing) return { ok: true, item: existing, created: false };
    if (current.length >= MAX_SAVED) return { ok: false, reason: "limit" };

    const item: SavedApi = {
        id: makeId(),
        name: cleanName(opts.name ?? "") ?? suggestName(url, opts.hint),
        url,
        createdAt: Date.now(),
        ...(opts.shape ? { shape: opts.shape } : {}),
    };
    commit([item, ...current]);
    return { ok: true, item, created: true };
}

export function removeApi(id: string): void {
    const current = getSnapshot();
    const next = current.filter((a) => a.id !== id);
    if (next.length !== current.length) commit(next);
}

export function removeByUrl(rawUrl: string): void {
    const url = normalizeUrl(rawUrl);
    if (!url) return;
    const current = getSnapshot();
    const next = current.filter((a) => a.url !== url);
    if (next.length !== current.length) commit(next);
}

export function renameApi(id: string, name: string): boolean {
    const clean = cleanName(name);
    if (!clean) return false;
    const current = getSnapshot();
    if (!current.some((a) => a.id === id)) return false;
    commit(current.map((a) => (a.id === id ? { ...a, name: clean } : a)));
    return true;
}