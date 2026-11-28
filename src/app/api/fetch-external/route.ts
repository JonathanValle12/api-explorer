import { NextResponse } from "next/server";
import { BlockList, isIP} from "node:net";
import {lookup} from "node:dns/promises";

// Direcciones que no son de internet público: el proxy no debe poder llegar a ellas
const internal = new BlockList();
internal.addSubnet("0.0.0.0", 8); // "esta red"
internal.addSubnet("10.0.0.0", 8); // red privada
internal.addSubnet("127.0.0.0", 8); // la propia máquina
internal.addSubnet("169.254.0.0", 16); // enlace local (metadatos de la nube)
internal.addSubnet("172.16.0.0", 12); // red privada
internal.addSubnet("192.168.0.0", 16); // red privada
internal.addAddress("::1", "ipv6"); // la propia máquina
internal.addSubnet("fc00::", 7, "ipv6"); // red privada
internal.addSubnet("fe80::", 10, "ipv6"); // enlace local

// Valida la URL y comprueba que no sea interna, devuelve la URL parseada
async function publicUrl(raw: string): Promise<URL> {
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        throw new Error("La URL no es válida.");
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("Solo se permiten URLs http(s).");
    }

    const host = url.hostname.replace(/^\[|\]$/g, ""); // quita corchetes de IPv6
    const family = isIP(host);
    const addresses = family ? [{ address: host, family }] : await lookup(host, { all: true });

    if (addresses.some((a) => internal.check(a.address, a.family === 6 ? "ipv6" : "ipv4"))) {
        throw new Error("No se permiten direcciones internas.");
    }

    return url;
}

// Proxy: el navegador llama aquí y este servidor consulta la API real
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url");

    if (!targetUrl) {
        return NextResponse.json({ error: "Falta indicar la URL objetivo." }, { status: 400 });
    }

    let url: URL;
    
    try {
        url= await publicUrl(targetUrl);
    } catch (err) {
        return NextResponse.json({ error: (err as Error).message}, { status: 400 });
    }

    try {
        // Las redirecciones no se siguen, podrian llevar a una dirección interna
        const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000)});

        if (res.status >= 300 && res.status < 400) {
            return NextResponse.json({ error: "La API redirige a otra dirección, prueba con la URL final." }, { status: 502 });
        }

        if (!res.ok) {
            return NextResponse.json(
                { error: `La API externa respondio con estado ${res.status}: ${res.statusText}` },
                { status: res.status }
            );
        }

        // Se lee como texto para dar un error claro cuando la URL no devuelve JSON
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
        const error = err as Error;
        return NextResponse.json({ error: error.message || "No se pudo conectar con el servidor externo." }, { status: 500 });
    }
}