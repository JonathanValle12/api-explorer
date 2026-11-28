import Link from "next/link";
import { Shape, exploreHref } from "@/services/analyzer";
import CardGridView from "./CardGridView";
import DetailView from "./DetailView";

export default function ApiVisualView({ shape }: { shape: Shape }) {
    if (shape.kind === "detail") return <DetailView data={shape.obj} />;

    if (shape.kind === "primitive") {
        return <p className="text-sm text-gray-500 text-center py-6">Valor recibido: {String(shape.value)}</p>;
    }

    return (
        <div className="space-y-3">
            <CardGridView items={shape.items} />
            {(shape.previous || shape.next) && (
                <div className="flex justify-between gap-3 text-xs font-medium">
                    {shape.previous ? (
                        <Link href={exploreHref(shape.previous)} className="px-3 py-2 rounded-xl border border-gray-200 bg-white hover:border-blue-300 text-blue-600">
                            ← Anterior
                        </Link>
                    ) : (
                        <span />
                    )}
                    {shape.next && (
                        <Link href={exploreHref(shape.next)} className="px-3 py-2 rounded-xl border border-gray-200 bg-white hover:border-blue-300 text-blue-600">
                            Siguiente →
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}
