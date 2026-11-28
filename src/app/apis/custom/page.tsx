"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { fetchViaProxy } from "@/services/api";
import { describeShape, detectShape, pickTitle } from "@/services/analyzer";
import type { SavedShape } from "@/services/savedApis";
import ApiViewContainer from "@/app/components/ui/ApiViewContainer";
import ApiVisualView from "@/app/components/ui/ApiVisualView";
import JsonRawView from "@/app/components/ui/JsonRawView";
import BackButton from "@/app/components/ui/BackButton";
import SaveApiButton from "@/app/components/ui/SaveApiButton";
import ViewToggle, { type ViewMode } from "@/app/components/ui/ViewToggle";

const getErrorMessage = (err: unknown, fallback = "Error al conectar con la URL") =>
    err instanceof Error && err.message ? err.message : fallback;

export default function ApisCustomPage() {
    return (
        <div className="space-y-6 max-w-4xl mx-auto py-2">
            <BackButton />
            <Suspense fallback={null}>
                <Explorer />
            </Suspense>
        </div>
    );
}

function Explorer() {
    const url = useSearchParams().get("url") ?? "";

    const [viewMode, setViewMode] = useState<ViewMode>("ui");

    // Resultado ligado a su URL: así "cargando" se deduce y no hace falta setState al empezar el efecto
    const [result, setResult] = useState<{ url: string; data: unknown; error: string | null } | null>(null);

    useEffect(() => {
        if (!url) return;
        let cancelled = false; // evita pisar datos si cambias de URL rápido

        fetchViaProxy<unknown>(url)
            .then((data) => !cancelled && setResult({ url, data, error: null }))
            .catch((err) => !cancelled && setResult({ url, data: null, error: getErrorMessage(err) }));

        return () => {
            cancelled = true;
        };
    }, [url]);

    const current = result?.url === url ? result : null;
    const loading = url !== "" && current === null;
    const error = current?.error ?? null;
    const data = current?.data ?? null;

    const shape = useMemo(() => (data === null ? null : detectShape(data)), [data]);

    const savedShape = useMemo<SavedShape | undefined>(() => {
        if (!shape) return undefined;
        return shape.kind === "list" ? { kind: "list", count: shape.items.length } : { kind: shape.kind };
    }, [shape]);

    const nameHint = useMemo(() => {
        if (!shape || shape.kind !== "detail") return null;
        return pickTitle(shape.obj).title;
    }, [shape]);

    if (!url) {
        return (
            <ApiViewContainer
                title="Explorador de API"
                description="Todavía no has indicado ninguna URL."
                loading={false}
                error={null}
            >
                <p className="text-sm text-gray-500">
                    Escribe una URL en{" "}
                    <Link href="/" className="text-blue-600 hover:underline">
                        Inicio
                    </Link>{" "}
                    o abre una de tus APIs guardadas.
                </p>
            </ApiViewContainer>
        );
    }

    return (
        <ApiViewContainer
            title="Explorador de API"
            description={`Endpoint analizado: ${url}`}
            loading={loading}
            error={error}
        >
            {shape && (
                <div className="space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200">
                        <span className="text-xs font-medium text-gray-500 pl-2">{describeShape(shape)}</span>
                        <div className="flex items-center gap-2">
                            <SaveApiButton url={url} shape={savedShape} hint={nameHint} />
                            <ViewToggle mode={viewMode} onChange={setViewMode} visualLabel="Vista Visual (Auto)" />
                        </div>
                    </div>

                    {viewMode === "ui" ? <ApiVisualView shape={shape} /> : <JsonRawView data={data} />}
                </div>
            )}
        </ApiViewContainer>
    );
}