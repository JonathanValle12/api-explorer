import { NextResponse } from "next/server";

interface ApiError {
    message: string;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url");

    if (!targetUrl) {
        return NextResponse.json({ error: "Falta indicar la URL objetivo." }, { status: 400 });
    }

    try {
        const res = await fetch(targetUrl);

        if (!res.ok) {
            return NextResponse.json(
                { error: `La API externa respondio con estado ${res.status}: ${res.statusText}` },
                { status: res.status }
            );
        }

        const text = await res.text();
        try {
            return NextResponse.json(JSON.parse(text));
        } catch {
            return NextResponse.json(
                { error: "Esa URL no devuelve JSON (parece una página web, no una API)." },
                { status: 422 }
            );
        }
    } catch (err) {
        const error = err as ApiError;
        return NextResponse.json({ error: error.message || "No se pudo conectar con el servidor externo." }, { status: 500 });
    }
}