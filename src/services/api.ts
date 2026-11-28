// Todas las peticiones pasan por el servidor (/api/fetch-external) para evitar problemas de CORS.
export async function fetchViaProxy<T>(url: string): Promise<T> {
    const res = await fetch(`/api/fetch-external?url=${encodeURIComponent(url)}`);
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Error HTTP: ${res.status}`);
    }
    return res.json() as Promise<T>;
}
