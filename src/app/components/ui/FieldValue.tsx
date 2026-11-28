import Image from "next/image";
import Link from "next/link";
import { Field, exploreHref, isApiUrl, refInfo, shortUrl } from "@/services/analyzer";

// Claves numéricas que no llevan separador de miles
const NO_THOUSANDS_KEY_RE = /year|año|id$|zip|postal|code|phone|tel|order|slot/i;

function formatNumber(key: string, n: number): string {
    if (!Number.isFinite(n)) return String(n);
    if (NO_THOUSANDS_KEY_RE.test(key) || Number.isInteger(n) && Math.abs(n) < 10000) return String(n);
    return n.toLocaleString("es-ES");
}

function formatDate(v: string): string {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return v;
    const hasTime = v.includes("T") || v.includes(" ");
    return hasTime ? d.toLocaleString("es-ES") : d.toLocaleDateString("es-ES");
}

// Algunas APIs devuelven HTML dentro del texto
const HTML_RE = /<\/?[a-z][^>]*>/i;

function plain(v: string): string {
    if (!HTML_RE.test(v)) return v;
    return v
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

// Acorta las URLs largas, el texto completo queda en el tooltip
function chipText(s: string): string {
    if (!/^https?:\/\//i.test(s)) return s;
    try {
        const parts = new URL(s).pathname.split("/").filter(Boolean);
        return parts.length ? "…/" + parts.slice(-2).join("/") : s;
    } catch {
        return s;
    }
}

export default function FieldValue({ field }: { field: Field }) {
    const { kind, value, key, label } = field;

    switch (kind) {
        case "boolean":
            return (
                <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        value ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-100 text-gray-500 border-gray-200"
                    }`}
                >{value ? "Sí" : "No"}</span>
            );

        case "number":
            return <span className="font-mono">{formatNumber(key, Number(value))}</span>;

        case "date":
            return <span>{formatDate(String(value))}</span>;

        case "email":
            return (
                <a href={`mailto:${String(value)}`} className="text-blue-600 hover:underline break-all">
                    {String(value)}
                </a>
            );

        case "url": {
            const href = String(value).trim();

            // Las URL de API se exploran dentro de la app, las de páginas web abren una pestaña nueva
            if (!isApiUrl(href)) {
                return (
                    <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        title={`Abrir ${href} en una pestaña nueva`}
                        className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-blue-600 hover:underline"
                    >
                        <span className="truncate">{shortUrl(href)}</span>
                        <span className="shrink-0 text-gray-400">↗</span>
                    </a>
                );
            }

            return (
                <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                    <Link href={exploreHref(href)} title={`Explorar ${href} en el probador`} className="text-blue-600 hover:underline truncate">
                        {shortUrl(href)}
                    </Link>
                    <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        title="Abrir el JSON crudo en una pestaña nueva"
                        aria-label="Abrir el JSON crudo en una pestaña nueva"
                        className="shrink-0 text-gray-400 hover:text-gray-700"
                    >↗</a>
                </span>
            );
        }

        case "ref": {
            const ref = refInfo(value);
            if (!ref) return <span>{JSON.stringify(value)}</span>;
            const text = ref.label.replace(/[-_]/g, " ");
            const base =
                "inline-block max-w-full truncate align-bottom px-2.5 py-1 rounded-full text-[11px] font-medium capitalize border";
            if (!ref.url) {
                return (
                    <span title={ref.label} className={`${base} bg-gray-50 text-gray-600 border-gray-200`}>
                        {text}
                    </span>
                );
            }
            return (
                <Link
                    href={exploreHref(ref.url)}
                    title={`${ref.label} · explorar ${ref.url}`}
                    className={`${base} bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100 transition-colors`}
                >{text} →</Link>
            );
        }

        case "image":
            return (
                <span className="relative inline-block w-12 h-12 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden align-middle">
                    <Image src={String(value).trim()} alt={label} fill className="object-contain" unoptimized />
                </span>
            );

        case "primitiveList": {
            const list = value as unknown[];
            const MAX_CHIPS = 3;
            return (
                <span className="flex flex-wrap gap-1 justify-end min-w-0">
                    {list.slice(0, MAX_CHIPS).map((v, i) => {
                        const full = String(v);
                        return (
                            <span
                                key={i}
                                title={full}
                                className="max-w-full truncate px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px]"
                            >{chipText(full)}</span>
                        );
                    })}
                    {list.length > MAX_CHIPS && (
                        <span className="px-1 py-0.5 text-[11px] text-gray-400">+{list.length - MAX_CHIPS} más</span>
                    )}
                </span>
            );
        }

        case "longtext":
            return <span className="line-clamp-3 whitespace-pre-line">{plain(String(value))}</span>;

        case "objectList":
            return <span className="text-gray-500">{(value as unknown[]).length} elementos</span>;

        case "object":
            return <span className="text-gray-500">{Object.keys(value as object).length} campos</span>;

        case "null":
            return <span className="text-gray-300">—</span>;

        default:
            return <span className="break-words">{plain(String(value))}</span>;
    }
}