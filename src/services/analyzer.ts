// Analiza cualquier JSON sin conocer la API y decide cómo mostrarlo (titulo, imagen, campos), con reglas propias
export type JsonObject = Record<string, unknown>;

export type ValueKind = | "null" | "boolean" | "number" | "text" | "longtext" | "date" | "email" | "url" | "image" | "ref" | "primitiveList" | "objectList" | "object";

export interface Field {
    key: string;
    label: string;
    kind: ValueKind;
    value: unknown;
    score: number;
}

export interface CardModel {
    title: string;
    badge: string;
    image: string | null;
    exploreUrl: string | null;
    fields: Field[];
    extra: Field[];
}

export interface Column {
    key: string;
    label: string;
}

export const DEFAULT_FIELDS = 6;

export interface DetailModel {
    title: string;
    subtitle: string | null;
    mainImage: string | null;
    gallery: string[];
    facts: Field[];
    refs: Field[];
    links: Field[];
    lists: Field[];
    objects: Field[];
}

export type Shape =
    | {
        kind: "list";
        items: unknown[];
        listKey: string | null;
        total: number | null;
        next: string | null;
        previous: string | null;
    }
    | { kind: "detail"; obj: JsonObject }
    | { kind: "primitive"; value: unknown };

export const isObject = (v: unknown): v is JsonObject =>
    typeof v === "object" && v !== null && !Array.isArray(v);

const HTTP_RE = /^https?:\/\/\S+$/i;

export const isHttpUrl = (v: unknown): v is string => typeof v === "string" && HTTP_RE.test(v.trim());

const IMAGE_EXT_RE = /\.(jpe?g|gif|png|webp|svg|avif)(\?.*)?$/i;
const IMAGE_KEY_RE = /avatar|image|img|photo|thumbnail|picture|sprite|logo/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}.*)?$/;

export function isImageUrl(value: unknown, key = ""): boolean {
    if (!isHttpUrl(value)) return false;
    const v = value.trim();
    return IMAGE_EXT_RE.test(v) || IMAGE_KEY_RE.test(key);
}

// Convierte nombres de campos como first_name en etiquetas legibles para mostrar
export function humanize(key: string): string {
    const s = key
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_\-.]+/g, " ")
        .trim()
        .toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
}

// Cambia los guiones por espacios en textos como "keen-eye" (solo si parecen un slug)
export function prettifySlug(s: string): string {
    return /^[a-z0-9]+([-_][a-z0-9]+)+$/.test(s) ? s.replace(/[-_]/g, " ") : s;
}

// Acorta una URL a dominio y ruta, sin parámetros (así no se enseñan claves de API)
export function shortUrl(url: string): string {
    try {
        const u = new URL(url);
        const path = u.pathname.replace(/\/$/, "");
        const text = u.host + path;
        return text.length > 48 ? text.slice(0, 45) + "…" : text;
    } catch {
        return url;
    }
}

// Adivina si una URL es de una API o de una página web, decide si "Explorar" la abre aqui o en otra pestaña
export function isApiUrl(url: string): boolean {
    try {
        const u = new URL(url.trim());
        const host = u.hostname.toLowerCase();
        if (host.split(".").some((part) => part === "api" || part.startsWith("api-") || part.endsWith("api"))) return true;
        if (host.includes("json")) return true; // jsonplaceholder, dummyjson...
        if (/(^|\/)(api|rest|graphql|v\d+(\.\d+)?)(\/|$)/i.test(u.pathname)) return true;
        if (/\.(geo)?json$/i.test(u.pathname)) return true;
        return u.searchParams.get("format") === "json";
    } catch {
        return false;
    }
}

export const exploreHref = (url: string) => `/apis/custom?url=${encodeURIComponent(url.trim())}`;

// Detecta enlaces a otros recursos con forma { name, url }, si la url está vacia, se muestra sin enlace
export function refInfo(v: unknown): { label: string; url: string | null } | null {
    if (!isObject(v)) return null;
    const keys = Object.keys(v);
    if (keys.length === 0 || keys.length > 3) return null;
    const urlKey = keys.find((k) => k === "url" || k === "href");
    const labelKey = keys.find((k) => k === "name" || k === "title");
    if (!urlKey || !labelKey) return null;
    const label = v[labelKey];
    const url = v[urlKey];
    if (typeof label !== "string" || label.trim() === "") return null;
    if (isHttpUrl(url)) return { label: label.trim(), url: url.trim() };
    if (url === "" || url === null) return { label: label.trim(), url: null };
    return null;
}

// Indica si un valor tiene algo útil: null, textos vacíos y objetos o listas vacías cuentan como "sin contenido"
export function hasContent(v: unknown): boolean {
    if (v === null || v === undefined) return false;
    if (typeof v === "string") return v.trim() !== "";
    if (Array.isArray(v)) return v.some(hasContent);
    if (isObject(v)) return Object.values(v).some(hasContent);
    return true;
}

// Decide que tipo de dato es un valor (texto, número, fecha, imagen, lista...) para saber cómo mostrarlo
export function classify(key: string, value: unknown): ValueKind {
    if (value === null || value === undefined) return "null";

    if (typeof value === "boolean") return "boolean";
    if (typeof value === "number" || typeof value === "bigint") return "number";
    if (typeof value === "string") {
        const s = value.trim();
        if (s === "") return "null";
        if (isImageUrl(s, key)) return "image";
        if (HTTP_RE.test(s)) return "url";
        if (EMAIL_RE.test(s)) return "email";
        if (DATE_RE.test(s) && !Number.isNaN(Date.parse(s))) return "date";
        return s.length > 140 ? "longtext" : "text";
    }

    if (Array.isArray(value)) {
        if (!hasContent(value)) return "null";
        return value.every((v) => v === null || typeof v !== "object") ? "primitiveList" : "objectList";
    }
    if (isObject(value)) {
        if (refInfo(value)) return "ref";
        return hasContent(value) ? "object" : "null";
    }
    return "text";
}

export interface KeyStat {
    count: number;
    distinct: number;
    total: number;
    kind: ValueKind;
    avgLen: number;
    codeLike: boolean;
}

// Mide cómo son los campos en toda la lista, para que se ordenen igual en todas las tarjetas
export type ListStats = Map<string, KeyStat>;

const CODE_VALUE_RE = /^\d+([.\-/]\d+)*$/;

export function listStats(items: unknown[]): ListStats {
    const sample = items.slice(0, 100).filter(isObject);
    const total = sample.length;

    interface Acc {
        count: number;
        values: Set<string>;
        kinds: Map<ValueKind, number>;
        textN: number;
        lenSum: number;
        codeN: number;
    }
    const acc = new Map<string, Acc>();

    for (const item of sample) {
        for (const [k, v] of Object.entries(item)) {
            let kind = classify(k, v);
            if (kind === "null") continue;
            if (kind === "longtext") kind = "text"; // el texto largo se decide después, con la longitud media de la lista
            const e = acc.get(k) ?? { count: 0, values: new Set<string>(), kinds: new Map(), textN: 0, lenSum: 0, codeN: 0 };
            e.count++;
            e.values.add(typeof v === "object" ? JSON.stringify(v).slice(0, 200) : String(v));
            e.kinds.set(kind, (e.kinds.get(kind) ?? 0) + 1);
            if (kind === "text" && typeof v === "string") {
                e.textN++;
                e.lenSum += v.trim().length;
                if (CODE_VALUE_RE.test(v.trim())) e.codeN++;
            }
            acc.set(k, e);
        }
    }

    const out: ListStats = new Map();
    acc.forEach((e, k) => {
        let kind: ValueKind = "text";
        let best = -1;
        e.kinds.forEach((n, kd) => {
            if (n > best) {
                best = n;
                kind = kd;
            }
        });
        const avgLen = e.textN ? e.lenSum / e.textN : 0;
        if (kind === "text" && avgLen > 140) kind = "longtext";
        out.set(k, {
            count: e.count,
            distinct: e.values.size,
            total,
            kind,
            avgLen,
            codeLike: e.textN > 0 && e.codeN / e.textN >= 0.8,
        });
    });
    return out;
}

// Campos técnicos (ids, hashes) que interesan menos al usuario
const TECH_KEY_RE = /^(id|_id|uuid|guid|node_id|etag|hash|sha|checksum|gravatar_id)$|_id$|^__/i;
const CATALOG_KEY_RE = /(^|_)(reference|accession|catalog|catalogue|inventory|sku|isbn|ean)(_|$)/i;

const BASE_SCORE: Record<ValueKind, number> = {
    ref: 60,
    text: 50,
    date: 45,
    email: 45,
    boolean: 40,
    number: 40,
    primitiveList: 35,
    longtext: 20,
    object: 10,
    objectList: 10,
    url: 5,
    image: 0,
    null: 0,
};

// Da puntos a campos según su tipo y su utilidad, los de más puntos se muestran primero
function scoreField(key: string, kind: ValueKind, value: unknown, stats?: ListStats): number {
    const st = stats?.get(key);
    const k = st ? st.kind : kind;
    let s = BASE_SCORE[k];

    if (TECH_KEY_RE.test(key)) s -= 30;
    if (CATALOG_KEY_RE.test(key)) s -= 20;

    if (k === "text") {
        const len = st ? st.avgLen : typeof value === "string" ? value.length : 0;
        const code = st ? st.codeLike : typeof value === "string" && CODE_VALUE_RE.test(value.trim());
        if (len <= 40) s += 5;
        if (code) s -= 20;
    }
    if (!st && k === "boolean" && value === false) s -= 5;

    if (st && st.total > 0) {
        s += Math.round((10 * st.count) / st.total);
        if (st.total > 1) {
            if (st.distinct <= 1) s -= 25; // si vale lo mismo en todos los elementos, aporta poco
            else if (st.distinct === st.total) s += 5;
        }
    }
    return s;
}

export function buildFields(
    obj: JsonObject,
    exclude: ReadonlySet<string> = new Set(),
    stats?: ListStats
): Field[] {
    return Object.entries(obj)
        .filter(([key]) => !exclude.has(key))
        .map(([key, value]) => {
            const kind = classify(key, value);
            return { key, label: humanize(key), kind, value, score: scoreField(key, kind, value, stats) };
        })
        .sort((a, b) => b.score - a.score);
}

const NAME_KEYS = ["name", "title", "label", "username", "login", "full_name", "fullname", "display_name", "nombre", "titulo", "slug"];
const ID_KEYS = ["code", "id", "_id", "uuid"];

const isTitleish = (v: unknown): v is string =>
    typeof v === "string" && v.trim() !== "" && v.length <= 120 && !isHttpUrl(v);

// Elige el titulo de un elemento buscando campos como name o title y si no los hay, otras alternativas
export function pickTitle(obj: JsonObject): { title: string | null; usedKey: string | null } {
    const keys = Object.keys(obj);
    const find = (cands: string[]) =>
        cands.map((c) => keys.find((k) => k.toLowerCase() === c)).find((k): k is string => !!k);

    const nameKey = find(NAME_KEYS.filter((k) => isTitleish(obj[keys.find((x) => x.toLowerCase() === k) ?? ""])));
    if (nameKey) return { title: String(obj[nameKey]).trim(), usedKey: nameKey };

    for (const [k, v] of Object.entries(obj)) {
        if (!isObject(v)) continue;
        const ref = refInfo(v);
        if (ref) return { title: ref.label, usedKey: k };
        const inner = NAME_KEYS.map((n) => Object.keys(v).find((x) => x.toLowerCase() === n))
            .find((x): x is string => !!x && isTitleish(v[x]));
        if (inner) return { title: String(v[inner]).trim(), usedKey: k };
    }

    const idKey = find(ID_KEYS.filter((k) => {
        const real = keys.find((x) => x.toLowerCase() === k);
        return real !== undefined && (typeof obj[real] === "string" || typeof obj[real] === "number");
    }));
    if (idKey) return { title: String(obj[idKey]), usedKey: idKey };

    const firstStr = Object.entries(obj).find(([, v]) => isTitleish(v) && !isImageUrl(v));
    if (firstStr) return { title: String(firstStr[1]).trim(), usedKey: firstStr[0] };

    return { title: null, usedKey: null };
}

const hasDirectTitle = (o: JsonObject) =>
    Object.keys(o).some((k) => NAME_KEYS.includes(k.toLowerCase()) && isTitleish(o[k]));

// Si cada elemento viene envuelto como { score, show: {...} }, usa el objeto de dentro
export function unwrapItem(item: unknown): unknown {
    if (!isObject(item)) return item;
    const entries = Object.entries(item);
    if (entries.length > 6 || hasDirectTitle(item)) return item;

    const rich = entries.filter(
        ([, v]) => isObject(v) && !refInfo(v) && Object.keys(v).length >= 4 && hasDirectTitle(v)
    );
    if (rich.length !== 1) return item;

    const [richKey, inner] = rich[0] as [string, JsonObject];
    const outer = Object.fromEntries(entries.filter(([k]) => k !== richKey));
    return { ...outer, ...inner };
}

export interface FoundImage {
    key: string;
    url: string;
}

// Recorre el JSON y reúne las URLs de imágenes que encuentre
export function collectImages(node: unknown, maxDepth = 4, limit = 24): FoundImage[] {
    const out: FoundImage[] = [];
    const seen = new Set<string>();

    const walk = (n: unknown, key: string, depth: number) => {
        if (out.length >= limit || depth > maxDepth) return;
        if (typeof n === "string") {
            if (isImageUrl(n, key) && !seen.has(n.trim())) {
                seen.add(n.trim());
                out.push({ key, url: n.trim() });
            }
        } else if (Array.isArray(n)) {
            for (const c of n) walk(c, key, depth + 1);
        } else if (isObject(n)) {
            for (const [k, v] of Object.entries(n)) walk(v, k, depth + 1);
        }
    };

    walk(node, "", 0);
    return out;
}

const MAIN_IMAGE_KEY_RE = /front_default|official|thumbnail|avatar|image|photo|picture|poster|cover|logo/i;

// Elige la imagen principal: una cuyo nombre sugiera portada o avatar y si no, la primera
export function pickMainImage(node: unknown, maxDepth = 4): string | null {
    const imgs = collectImages(node, maxDepth, 40);
    return (imgs.find((i) => MAIN_IMAGE_KEY_RE.test(i.key)) ?? imgs[0])?.url ?? null;
}

// Indica si un valor solo contiene imágenes, para no mostrarlo como datos
export function isImageOnly(node: unknown): boolean {
    let images = 0;
    let others = 0;
    const walk = (n: unknown, key: string, depth: number) => {
        if (depth > 8 || n === null || n === undefined) return;
        if (typeof n === "string") {
            if (isImageUrl(n, key)) images++;
            else others++;
        } else if (typeof n === "number" || typeof n === "boolean") {
            others++;
        } else if (Array.isArray(n)) {
            n.forEach((c) => walk(c, key, depth + 1));
        } else if (isObject(n)) {
            Object.entries(n).forEach(([k, v]) => walk(v, k, depth + 1));
        }
    };
    walk(node, "", 0);
    return images > 0 && others === 0;
}

const LIST_KEYS = ["results", "items", "data", "list", "content", "elements", "entries", "records", "hits", "rows", "docs", "products", "users"];
const TOTAL_KEYS = ["count", "total", "totalResults", "total_results", "total_count", "totalCount"];

// Detecta si la respuesta es una lista, un registro único o un valor simple
export function detectShape(data: unknown): Shape {
    if (Array.isArray(data)) {
        return { kind: "list", items: data, listKey: null, total: data.length, next: null, previous: null };
    }
    if (!isObject(data)) return { kind: "primitive", value: data };

    const scalarCount = Object.values(data).filter((v) => v === null || typeof v !== "object").length;
    const arrays = Object.entries(data).filter(([, v]) => Array.isArray(v) && v.length > 0);

    let listKey: string | null = null;
    const known = LIST_KEYS.find((k) => Array.isArray(data[k]));
    if (known && scalarCount <= 8) listKey = known;
    else if (arrays.length === 1 && scalarCount <= 4) listKey = arrays[0][0];

    if (!listKey) return { kind: "detail", obj: data };

    const total = TOTAL_KEYS.map((k) => data[k]).find((v): v is number => typeof v === "number") ?? null;
    return {
        kind: "list",
        items: data[listKey] as unknown[],
        listKey,
        total,
        next: isHttpUrl(data.next) ? data.next : null,
        previous: isHttpUrl(data.previous) ? data.previous : null,
    };
}

export function describeShape(shape: Shape): string {
    if (shape.kind === "detail") return "Registro único";
    if (shape.kind === "primitive") return "Valor simple";
    const n = shape.items.length;
    const of = shape.total !== null && shape.total > n ? ` de ${shape.total}` : "";
    return `Lista · ${n}${of} elementos${shape.listKey ? ` (en «${shape.listKey}»)` : ""}`;
}

const SELF_URL_KEYS = ["url", "href", "link", "permalink", "self"];
const API_LINK_KEYS = ["api_link", "apilink", "api_url", "apiurl", "resource_url"];

// Busca en un elemento el enlace a su propia página en la API (por ejemplo _links.self)
function findApiLink(item: JsonObject): string | null {
    const links = item._links ?? item.links;
    if (isObject(links)) {
        const self = links.self;
        if (isHttpUrl(self)) return self.trim();
        if (isObject(self) && isHttpUrl(self.href)) return self.href.trim();
    }
    for (const k of Object.keys(item)) {
        if (API_LINK_KEYS.includes(k.toLowerCase()) && isHttpUrl(item[k])) return (item[k] as string).trim();
    }
    return null;
}
// Tipos que no se muestran como fila en la tarjeta, porque se pintan aparte
const HIDDEN_KINDS: ValueKind[] = ["image", "url", "null", "object", "objectList"];

// Convierte objetos anidados en filas planas, como "Address > Geo > Lat"
function flatten(fields: Field[], maxDepth = 2, limit = 80): Field[] {
    const out: Field[] = [];

    const walk = (key: string, label: string, kind: ValueKind, value: unknown, depth: number) => {
        if (out.length >= limit || kind === "null" || kind === "image") return;
        if (kind === "object" && depth < maxDepth && isObject(value)) {
            for (const [k, v] of Object.entries(value)) {
                walk(`${key}.${k}`, `${label} › ${humanize(k)}`, classify(k, v), v, depth + 1);
            }
            return;
        }
        out.push({ key, label, kind, value, score: 0 });
    };

    for (const f of fields) walk(f.key, f.label, f.kind, f.value, 0);
    return out;
}

export interface CardOptions {
    maxFields?: number;
    pick?: string[] | null;
}

// Prepara los datos de una tarjeta: titulo, imagen, id de la esquina, enlace y campos principales
export function buildCard(item: unknown, index: number, stats?: ListStats, opts: CardOptions = {}): CardModel {
    const { maxFields = DEFAULT_FIELDS, pick = null } = opts;
    const badge = `#${index + 1}`;

    if (!isObject(item)) {
        if (typeof item === "string" && isImageUrl(item)) {
            return { title: "", badge, image: item.trim(), exploreUrl: null, fields: [], extra: [] };
        }
        if (isHttpUrl(item)) {
            return { title: shortUrl(item), badge, image: null, exploreUrl: item.trim(), fields: [], extra: [] };
        }
        const text = item === null || item === undefined ? "—" : typeof item === "object" ? JSON.stringify(item) : String(item);
        return { title: prettifySlug(text), badge, image: null, exploreUrl: null, fields: [], extra: [] };
    }

    const { title, usedKey } = pickTitle(item);
    const exclude = new Set<string>();
    if (usedKey) exclude.add(usedKey);

    // El id va en la esquina si es corto, si no, se muestra la posición del elemento
    let cornerBadge = badge;
    const idKey = Object.keys(item).find((k) => k.toLowerCase() === "id");
    const idVal = idKey ? item[idKey] : undefined;
    if (idKey && idKey !== usedKey && (typeof idVal === "number" || typeof idVal === "string") && String(idVal).length <= 8) {
        cornerBadge = `#${idVal}`;
        exclude.add(idKey);
    }

    // Enlace de "Explorer": el de la API si lo hay, si no, url, href o similares
    let exploreUrl: string | null = findApiLink(item);
    for (const k of SELF_URL_KEYS) {
        const real = Object.keys(item).find((x) => x.toLowerCase() === k);
        if (real && isHttpUrl(item[real]) && !isImageUrl(item[real], real)) {
            if (!exploreUrl) exploreUrl = (item[real] as string).trim();
            exclude.add(real);
            break;
        }
    }
    if (!exploreUrl && usedKey) exploreUrl = refInfo(item[usedKey])?.url ?? null;

    const all = buildFields(item, exclude, stats);
    const eligible = all.filter((f) => !HIDDEN_KINDS.includes(f.kind));

    const shown = pick
        ? pick.map((k) => eligible.find((f) => f.key === k)).filter((f): f is Field => !!f)
        : eligible.slice(0, maxFields);
    const shownKeys = new Set(shown.map((f) => f.key));

    return {
        title: prettifySlug(title ?? `Elemento ${index + 1}`),
        badge: cornerBadge,
        image: pickMainImage(item, 2),
        exploreUrl,
        fields: shown,
        extra: flatten(all.filter((f) => !shownKeys.has(f.key))),
    };
}

// Campos que el usuario puede activar o desactivar, solo si aparecen en al menos el 30% de los elementos
export function listColumns(items: unknown[], stats: ListStats, max = 14): Column[] {
    const first = items.find(isObject);
    if (!first) return [];
    const { usedKey } = pickTitle(first);

    return [...stats.entries()]
        .filter(
            ([key, st]) =>
                key !== usedKey &&
                key.toLowerCase() !== "id" &&
                !HIDDEN_KINDS.includes(st.kind) &&
                st.total > 0 &&
                st.count / st.total >= 0.3
        )
        .map(([key, st]) => ({ key, label: humanize(key), score: scoreField(key, st.kind, undefined, stats) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, max)
        .map(({ key, label }) => ({ key, label }));
}

// Reparte los campos de un registro en grupos: datos, referencias, enlaces, listas, objetos e imágenes
export function buildDetail(obj: JsonObject): DetailModel {
    const { title, usedKey } = pickTitle(obj);

    const idKey = Object.keys(obj).find((k) => k.toLowerCase() === "id");
    const idVal = idKey ? obj[idKey] : undefined;
    const idIsPrimitive = typeof idVal === "string" || typeof idVal === "number";
    const subtitle = idKey && idKey !== usedKey && idIsPrimitive ? `#${idVal}` : null;

    const exclude = new Set<string>();
    if (usedKey) exclude.add(usedKey);
    if (subtitle && idKey) exclude.add(idKey);

    const fields = buildFields(obj, exclude);
    const model: DetailModel = {
        title: prettifySlug(title ?? "Información del recurso"),
        subtitle,
        mainImage: pickMainImage(obj, 4),
        gallery: [],
        facts: [],
        refs: [],
        links: [],
        lists: [],
        objects: [],
    };

    for (const f of fields) {
        switch (f.kind) {
            case "boolean":
            case "number":
            case "text":
            case "longtext":
            case "date":
            case "email":
                model.facts.push(f);
                break;
            case "ref":
                model.refs.push(f);
                break;
            case "url":
                model.links.push(f);
                break;
            case "primitiveList":
            case "objectList":
                if (!isImageOnly(f.value)) model.lists.push(f);
                break;
            case "object":
                if (!isImageOnly(f.value)) model.objects.push(f);
                break;
            default:
                break;
        }
    }

    // Las listas más cortas primero
    model.lists.sort((a, b) => (a.value as unknown[]).length - (b.value as unknown[]).length);

    model.gallery = collectImages(obj, 4, 24)
        .map((i) => i.url)
        .filter((u) => u !== model.mainImage);

    return model;
}