"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import FieldValue from "./FieldValue";
import CardGridView from "./CardGridView";
import { buildDetail, buildFields, Field, JsonObject } from "@/services/analyzer";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-3">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1">{title}</h4>
            {children}
        </section>
    );
}

function PrimitiveChips({ values }: { values: unknown[] }) {
    const [all, setAll] = useState(false);
    const shown = all ? values : values.slice(0, 20);
    return (
        <div className="flex flex-wrap gap-1.5">
            {shown.map((v, i) => (
                <span key={i} className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">
                    {v === null ? "—" : String(v)}
                </span>
            ))}
            {values.length > 20 && !all && (
                <button onClick={() => setAll(true)} className="text-xs text-blue-600 hover:underline cursor-pointer px-1">
                    ver {values.length - 20} más
                </button>
            )}
        </div>
    );
}

function RawBlock({ label, value }: { label: string; value: unknown }) {
    return (
        <details className="text-xs">
            <summary className="cursor-pointer text-gray-500 hover:text-gray-800">{label}</summary>
            <pre className="mt-2 bg-slate-900 text-emerald-300 rounded-lg p-3 overflow-auto max-h-48 text-[11px]">
                {JSON.stringify(value, null, 2)}
            </pre>
        </details>
    );
}

// Objetos anidados desplegables, a partir de 2 niveles se muestra el JSON en crudo
function ObjectBlock({ label, value, depth = 0 }: { label: string; value: JsonObject; depth?: number }) {
    const fields = buildFields(value).filter((f) => f.kind !== "null");
    return (
        <details className="border border-gray-200 rounded-xl bg-gray-50/50">
            <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-gray-700">
                {label} <span className="text-gray-400 font-normal">({fields.length})</span>
            </summary>
            <div className="px-4 pb-3 divide-y divide-gray-100">
                {fields.map((f) => {
                    if (f.kind === "object" && depth < 2) {
                        return (
                            <div key={f.key} className="py-2">
                                <ObjectBlock label={f.label} value={f.value as JsonObject} depth={depth + 1} />
                            </div>
                        );
                    }
                    if (f.kind === "object" || f.kind === "objectList") {
                        return (
                            <div key={f.key} className="py-2">
                                <RawBlock label={f.label} value={f.value} />
                            </div>
                        );
                    }
                    return (
                        <div key={f.key} className="py-2 flex justify-between items-start gap-4 text-xs">
                            <span className="text-gray-500 shrink-0">{f.label}</span>
                            <span className="text-gray-900 font-medium text-right min-w-0">
                                <FieldValue field={f} />
                            </span>
                        </div>
                    );
                })}
            </div>
        </details>
    );
}

function ListSection({ field }: { field: Field }) {
    const arr = field.value as unknown[];
    return (
        <Section title={`${field.label} (${arr.length})`}>
            {field.kind === "objectList" ? <CardGridView items={arr} initial={6} /> : <PrimitiveChips values={arr} />}
        </Section>
    );
}

export default function DetailView({ data }: { data: JsonObject }) {
    const d = useMemo(() => buildDetail(data), [data]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl border border-gray-100">
                {d.mainImage && (
                    <div className="relative w-32 h-32 bg-white border border-gray-200 rounded-2xl shrink-0 overflow-hidden shadow-sm">
                        <Image src={d.mainImage} alt={d.title} fill className="object-contain p-2" unoptimized />
                    </div>
                )}
                <div className="text-center sm:text-left min-w-0 space-y-1">
                    <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-100/60 px-2.5 py-1 rounded-full uppercase tracking-wider">
                        Registro único
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 capitalize tracking-tight break-words mt-1">{d.title}</h3>
                    {d.subtitle && <p className="text-xs font-mono text-gray-500">{d.subtitle}</p>}
                </div>
            </div>

            {d.facts.length > 0 && (
                <Section title="Datos principales">
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {d.facts.map((f) => (
                            <div
                                key={f.key}
                                className={`bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5 min-w-0 ${f.kind === "longtext" ? "col-span-full" : ""}`}
                            >
                                <dt className="text-[11px] text-gray-400">{f.label}</dt>
                                <dd className="text-sm text-gray-900 font-medium mt-0.5 break-words">
                                    <FieldValue field={f} />
                                </dd>
                            </div>
                        ))}
                    </dl>
                </Section>
            )}

            {d.refs.length > 0 && (
                <Section title="Relacionado">
                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                        {d.refs.map((f) => (
                            <div key={f.key} className="flex items-center gap-2 text-xs">
                                <span className="text-gray-400">{f.label}</span>
                                <FieldValue field={f} />
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {d.lists.map((f) => (
                <ListSection key={f.key} field={f} />
            ))}

            {d.objects.length > 0 && (
                <Section title="Más información">
                    <div className="space-y-2">
                        {d.objects.map((f) => (
                            <ObjectBlock key={f.key} label={f.label} value={f.value as JsonObject} />
                        ))}
                    </div>
                </Section>
            )}

            {d.links.length > 0 && (
                <Section title="Enlaces">
                    <div className="divide-y divide-gray-100 bg-gray-50/50 rounded-xl border border-gray-100 px-4">
                        {d.links.map((f) => (
                            <div key={f.key} className="py-2.5 flex justify-between items-center gap-4 text-xs">
                                <span className="text-gray-500 shrink-0">{f.label}</span>
                                <span className="min-w-0">
                                    <FieldValue field={f} />
                                </span>
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {d.gallery.length > 0 && (
                <Section title={`Imágenes (${d.gallery.length})`}>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {d.gallery.map((src) => (
                            <div key={src} className="relative h-20 bg-gray-50 border border-gray-100 rounded-lg overflow-hidden">
                                <Image src={src} alt="" fill className="object-contain p-1" unoptimized />
                            </div>
                        ))}
                    </div>
                </Section>
            )}
        </div>
    );
}
