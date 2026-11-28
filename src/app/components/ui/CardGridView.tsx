"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CardModel, DEFAULT_FIELDS, buildCard, exploreHref, isApiUrl, listColumns, listStats, unwrapItem } from "@/services/analyzer";
import FieldValue from "./FieldValue";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex justify-between items-start gap-3 text-xs">
            <dt className="text-gray-400 max-w-[45%] shrink-0 break-words">{label}</dt>
            <dd className="text-gray-800 font-medium text-right min-w-0 flex-1 break-words overflow-hidden">{children}</dd>
        </div>
    );
}

export function CardView({ card }: { card: CardModel }) {
    return (
        <div className="relative p-4 border border-gray-200 rounded-xl bg-white shadow-sm hover:border-blue-300 transition-all flex flex-col gap-3 min-w-0">
            <span className="absolute top-3 right-3 z-10 text-[10px] font-mono font-bold text-blue-600 bg-blue-50/95 border border-blue-100 px-2 py-0.5 rounded-md shadow-sm">
                {card.badge}
            </span>

            {card.image && (
                <div className="relative w-full h-24 bg-gray-50 rounded-lg overflow-hidden">
                    <Image src={card.image} alt={card.title || "Imagen"} fill className="object-contain" unoptimized />
                </div>
            )}

            {card.title && (
                <h4 className="font-bold text-gray-900 text-sm capitalize pr-12 break-words line-clamp-2">{card.title}</h4>
            )}

            {card.fields.length > 0 && (
                <dl className="space-y-1.5 border-t border-gray-100 pt-2">
                    {card.fields.map((f) => (
                        <Row key={f.key} label={f.label}>
                            <FieldValue field={f} />
                        </Row>
                    ))}
                </dl>
            )}

            {(card.extra.length > 0 || card.exploreUrl) && (
                <div className="flex items-center justify-between gap-2 mt-auto">
                    {card.extra.length > 0 ? (
                        <span className="text-[11px] text-gray-400">+{card.extra.length} campos en JSON Raw</span>
                    ) : (
                        <span />
                    )}
                    {card.exploreUrl &&
                        (isApiUrl(card.exploreUrl) ? (
                            <Link href={exploreHref(card.exploreUrl)} className="text-xs font-medium text-blue-600 hover:underline shrink-0">
                                Explorar →
                            </Link>
                        ) : (
                            <a
                                href={card.exploreUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-medium text-blue-600 hover:underline shrink-0"
                            >Abrir página ↗</a>
                        ))}
                </div>
            )}
        </div>
    );
}

// Las estadisticas se calculan sobre la lista para que los campos salgan en el mismo orden en cada tarjeta
export default function CardGridView({ items: rawItems, initial = 24 }: { items: unknown[]; initial?: number }) {
    const items = useMemo(() => rawItems.map(unwrapItem), [rawItems]);
    const [visible, setVisible] = useState(initial);
    const [picked, setPicked] = useState<string[] | null>(null);
    const [panel, setPanel] = useState(false);

    const stats = useMemo(() => listStats(items), [items]);
    const columns = useMemo(() => listColumns(items, stats), [items, stats]);
    const autoKeys = useMemo(() => columns.slice(0, DEFAULT_FIELDS).map((c) => c.key), [columns]);
    const active = new Set(picked ?? autoKeys);

    const cards = useMemo(
        () => items.slice(0, visible).map((item, i) => buildCard(item, i, stats, { pick: picked })),
        [items, visible, stats, picked]
    );

    if (items.length === 0) {
        return <p className="text-sm text-gray-500 text-center py-6">La lista está vacía.</p>;
    }

    const toggle = (key: string) => {
        const base = picked ?? autoKeys;
        setPicked(base.includes(key) ? base.filter((k) => k !== key) : [...base, key]);
    };

    const remaining = items.length - visible;

    return (
        <div className="space-y-3">
            {columns.length > DEFAULT_FIELDS && (
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                        <button
                            onClick={() => setPanel((p) => !p)}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:border-blue-300 cursor-pointer"
                        >
                            Campos visibles {panel ? "▲" : "▼"}
                        </button>
                        {picked && (
                            <button onClick={() => setPicked(null)} className="text-blue-600 hover:underline cursor-pointer">
                                Restablecer (auto)
                            </button>
                        )}
                    </div>
                    {panel && (
                        <div className="flex flex-wrap gap-1.5 p-3 bg-gray-50 border border-gray-200 rounded-xl">
                            {columns.map((c) => (
                                <button
                                    key={c.key}
                                    aria-pressed={active.has(c.key)}
                                    onClick={() => toggle(c.key)}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                                        active.has(c.key)
                                            ? "bg-blue-600 text-white border-blue-600"
                                            : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
                                    }`}
                                >
                                    {c.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 items-start">
                {cards.map((card, i) => (
                    <CardView key={i} card={card} />
                ))}
            </div>
            {remaining > 0 && (
                <button
                    onClick={() => setVisible((v) => v + Math.max(initial, 12))}
                    className="w-full py-2 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors cursor-pointer"
                >Mostrar más ({remaining} restantes)</button>
            )}
        </div>
    );
}