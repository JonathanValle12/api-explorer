"use client";

import { useRouter } from "next/navigation";

export default function BackButton({ fallbackHref = "/", label = "Volver" }: { fallbackHref?: string; label?: string }) {
    const router = useRouter();

    const goBack = () => {
        // Sin historial (página abierta directamente) se va a Inicio
        if (window.history.length > 1) router.back();
        else router.push(fallbackHref);
    };

    return (
        <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 hover:border-blue-300 hover:text-blue-600 transition-colors cursor-pointer"
        >
            <span aria-hidden>←</span> {label}
        </button>
    );
}
