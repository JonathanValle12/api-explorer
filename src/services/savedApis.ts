export type SavedShapeKind = "list" | "detail" | "primitive";

export interface SavedShape {
    kind: SavedShapeKind;
    count?: number;
}

export interface SavedApi {
    id: string;
    name: string;
    url: string;
    createdAt: number;
    shape?: SavedShape;
}

export interface ExampleApi {
    name: string;
    url: string;
    description: string;
}

// Nombre con el que se guardan en el navegador, si cambia el formato, subir la versión (v1 -> v2)
export const STORAGE_KEY = "lab-apis:saved:v1";
export const MAX_SAVED = 100;
export const MAX_NAME_LENGTH = 60;

export const EXAMPLE_APIS: ExampleApi[] = [
    {
        name: "PokeAPI · Pikachu",
        url: "https://pokeapi.co/api/v2/pokemon/pikachu",
        description: "Registro único con sprites, habilidades y movimientos.",
    },
    {
        name: "Rick and Morty · Personajes",
        url: "https://rickandmortyapi.com/api/character",
        description: "Lista paginada con imágenes y referencias a otros recursos.",
    },
    {
        name: "tvmaze · Búsqueda de series",
        url: "https://api.tvmaze.com/search/shows?q=breaking",
        description: "Elementos envueltos en { score, show }.",
    },
    {
        name: "JSONPlaceholder · Usuarios",
        url: "https://jsonplaceholder.typicode.com/users",
        description: "Lista con objetos anidados (address, company).",
    },
    {
        name: "Fakestore · Productos",
        url: "https://fakestoreapi.com/products",
        description: "Lista con imagen, precio y categoría.",
    },
    {
        name: "GitHub · Repositorio next.js",
        url: "https://api.github.com/repos/vercel/next.js",
        description: "Objeto grande con owner y licencia anidados.",
    },
];

// Acepta solo URLs http(s) y quita el #fragmento, devuelve null si no es válida
export function normalizeUrl(raw: string): string | null {
    try {
        const u = new URL(raw.trim());
        if (u.protocol !== "http:" && u.protocol !== "https:") return null;
        u.hash = "";
        return u.toString();
    } catch {
        return null;
    }
}

// Partes de la ruta que no sirven para el nombre (api, rest, v1, v2...)
const GENERIC_SEGMENT_RE = /^(api|apis|rest|json|v\d+(\.\d+)*)$/i;

function capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

// Crea un nombre automático como "Users 1 · Jsonplaceholder", o usa el titulo real del dato si se conoce
export function suggestName(url: string, hint?: string | null): string {
    try {
        const u = new URL(url);
        const labels = u.hostname.replace(/^www\./, "").replace(/^api[.-]/, "").split(".");
        const brand = capitalize(labels[0] || u.hostname);

        const segments = u.pathname
            .split("/")
            .filter((s) => s && !GENERIC_SEGMENT_RE.test(s))
            .slice(-2)
            .map((s) => decodeURIComponent(s).replace(/[-_]+/g, " "));
        const resource = capitalize(segments.join(" ").trim());

        const first = (hint ?? "").replace(/\s+/g, " ").trim();
        const main = first || resource;
        const text = main ? `${main} · ${brand}` : brand;
        return text.length > 48 ? text.slice(0, 47) + "…" : text;
    } catch {
        return url.slice(0, 48);
    }
}

// Limpia el nombre (espacios y longitud máxima): devuelve null si queda vacio
export function cleanName(name: string): string | null {
    const clean = name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH).trim();
    return clean === "" ? null : clean;
}

export function makeId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function describeSaved(shape?: SavedShape): string | null {
    if (!shape) return null;
    if (shape.kind === "detail") return "Registro único";
    if (shape.kind === "primitive") return "Valor simple";
    return shape.count === undefined ? "Lista" : `Lista · ${shape.count} elementos`;
}

function parseShape(v: unknown): SavedShape | undefined {
    if (typeof v !== "object" || v === null) return undefined;
    const o = v as Record<string, unknown>;
    const kind = o.kind;
    if (kind !== "list" && kind !== "detail" && kind !== "primitive") return undefined;
    const count = typeof o.count === "number" && Number.isInteger(o.count) && o.count >= 0 ? o.count : undefined;
    return count === undefined ? { kind } : { kind, count };
}

// Lee lo guardado en el navegador, si hay datos rotos o repetidos, los descarta en vez de dar error
export function parseSaved(raw: string | null): SavedApi[] {
    if (!raw) return [];
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return [];
    }
    if (!Array.isArray(data)) return [];

    const out: SavedApi[] = [];
    const seen = new Set<string>();
    for (const item of data) {
        if (typeof item !== "object" || item === null) continue;
        const o = item as Record<string, unknown>;
        const url = typeof o.url === "string" ? normalizeUrl(o.url) : null;
        if (!url || seen.has(url)) continue;

        const name = typeof o.name === "string" ? cleanName(o.name) : null;
        const id = typeof o.id === "string" && o.id !== "" ? o.id : makeId();
        const createdAt = typeof o.createdAt === "number" && Number.isFinite(o.createdAt) ? o.createdAt : Date.now();
        const shape = parseShape(o.shape);

        seen.add(url);
        out.push({ id, name: name ?? suggestName(url), url, createdAt, ...(shape ? { shape } : {}) });
    }
    return out.slice(0, MAX_SAVED);
}