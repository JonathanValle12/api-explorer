"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSavedApis } from "@/hooks/useSavedApis";
import { exploreHref, shortUrl } from "@/services/analyzer";
import { MAX_NAME_LENGTH, SavedApi, describeSaved } from "@/services/savedApis";

function SavedApiCard({
    api,
    onRename,
    onRemove,
}: {
    api: SavedApi;
    onRename: (id: string, name: string) => void;
    onRemove: (id: string) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(api.name);
    const [confirming, setConfirming] = useState(false);
    const cancelled = useRef(false); // evita que onBlur guarde el nombre al cancelar con Esc

    const startEdit = () => {
        cancelled.current = false;
        setDraft(api.name);
        setConfirming(false);
        setEditing(true);
    };

    const finishEdit = () => {
        if (!cancelled.current) {
            const clean = draft.trim();
            if (clean && clean !== api.name) onRename(api.id, clean);
        }
        setEditing(false);
    };

    const shapeLabel = describeSaved(api.shape);

    return (
        <div className="group relative bg-white rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all">
            {editing ? (
                <div className="p-4 space-y-1">
                    <input
                        autoFocus
                        value={draft}
                        maxLength={MAX_NAME_LENGTH}
                        aria-label="Nombre de la API"
                        onChange={(e) => setDraft(e.target.value)}
                        onBlur={finishEdit}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") finishEdit();
                            if (e.key === "Escape") {
                                cancelled.current = true;
                                setEditing(false);
                            }
                        }}
                        className="w-full text-sm font-bold text-gray-900 border border-blue-400 rounded-lg px-2 py-1 focus:outline-none"
                    />
                    <p className="text-[11px] text-gray-400">Enter para guardar · Esc para cancelar</p>
                </div>
            ) : (
                <Link href={exploreHref(api.url)} className="block p-4 pr-20 rounded-xl">
                    <h4 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                        {api.name}
                    </h4>
                    <p className="text-xs text-gray-500 mt-1 truncate" title={api.url}>
                        {shortUrl(api.url)}
                    </p>
                    {shapeLabel && (
                        <span className="inline-block mt-2 px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[11px]">
                            {shapeLabel}
                        </span>
                    )}
                </Link>
            )}

            {!editing &&
                (confirming ? (
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-white rounded-lg pl-2 text-[11px]">
                        <span className="text-gray-500">¿Quitar?</span>
                        <button
                            onClick={() => onRemove(api.id)}
                            className="px-2 py-1 rounded-md bg-red-50 text-red-700 font-medium hover:bg-red-100 cursor-pointer"
                        >Sí</button>
                        <button
                            onClick={() => setConfirming(false)}
                            className="px-2 py-1 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer"
                        >No</button>
                    </div>
                ) : (
                    <div className="absolute top-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                            onClick={startEdit}
                            aria-label={`Renombrar ${api.name}`}
                            title="Renombrar"
                            className="w-7 h-7 rounded-md text-gray-400 hover:text-gray-800 hover:bg-gray-100 cursor-pointer"
                        >✎</button>
                        <button
                            onClick={() => setConfirming(true)}
                            aria-label={`Quitar ${api.name}`}
                            title="Quitar"
                            className="w-7 h-7 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >✕</button>
                    </div>
                ))}
        </div>
    );
}

export default function SavedApisSection() {
    const { items, ready, remove, rename } = useSavedApis();

    return (
        <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">
                Mis APIs{ready && items.length > 0 ? ` (${items.length})` : ""}
            </h3>

            {!ready ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-hidden>
                    <div className="h-[84px] rounded-xl bg-gray-100 animate-pulse" />
                    <div className="h-[84px] rounded-xl bg-gray-100 animate-pulse" />
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white/50 p-6 text-center">
                    <p className="text-sm text-gray-600">Todavía no has guardado ninguna API.</p>
                    <p className="text-xs text-gray-400 mt-1">
                        Prueba una URL y pulsa «☆ Guardar», o empieza por uno de los ejemplos.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {items.map((api) => (
                        <SavedApiCard key={api.id} api={api} onRename={rename} onRemove={remove} />
                    ))}
                </div>
            )}
        </section>
    );
}