"use client";

import Link from "next/link";
import { useSavedApis } from "@/hooks/useSavedApis";
import { exploreHref } from "@/services/analyzer";
import { EXAMPLE_APIS } from "@/services/savedApis";

export default function ExampleApis() {
    const { ready, isSaved, add } = useSavedApis();

    return (
        <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Ejemplos para probar</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {EXAMPLE_APIS.map((ex) => {
                    const saved = ready && isSaved(ex.url);
                    return (
                        <div
                            key={ex.url}
                            className="flex items-start gap-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all"
                        >
                            <Link href={exploreHref(ex.url)} className="group block flex-1 min-w-0">
                                <h4 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                                    {ex.name}
                                </h4>
                                <p className="text-xs text-gray-500 mt-1">{ex.description}</p>
                            </Link>
                            <button
                                type="button"
                                disabled={!ready || saved}
                                onClick={() => add(ex.url, { name: ex.name })}
                                aria-label={saved ? `${ex.name} ya está guardada` : `Guardar ${ex.name}`}
                                className="shrink-0 px-2.5 py-1 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-600 hover:border-blue-300 hover:text-blue-600 disabled:cursor-default disabled:text-emerald-700 disabled:border-emerald-200 disabled:bg-emerald-50 transition-colors cursor-pointer"
                            >{saved ? "✓ Guardada" : "☆ Guardar"}</button>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}