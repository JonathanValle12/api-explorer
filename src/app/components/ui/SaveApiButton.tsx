"use client";

import { useSavedApis } from "@/hooks/useSavedApis";
import { MAX_SAVED, SavedShape } from "@/services/savedApis";

export default function SaveApiButton({ url, shape, hint }: { url: string; shape?: SavedShape; hint?: string | null }) {
    const { ready, items, isSaved, add, removeByUrl } = useSavedApis();

    // Reserva el hueco hasta poder leer localStorage para que el botón no salte
    if (!ready) return <span className="inline-block h-[30px] w-[96px]" aria-hidden />;

    const saved = isSaved(url);
    const full = !saved && items.length >= MAX_SAVED;

    return (
        <button
            type="button"
            onClick={() => (saved ? removeByUrl(url) : add(url, { shape, hint }))}
            disabled={full}
            aria-pressed={saved}
            title={
                full
                    ? `Has llegado al máximo de ${MAX_SAVED} APIs guardadas`
                    : saved
                    ? "Quitar de Mis APIs"
                    : "Guardar en Mis APIs"
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                saved
                    ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                    : "bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600"
            }`}
        >{saved ? "★ Guardada" : "☆ Guardar"}</button>
    );
}