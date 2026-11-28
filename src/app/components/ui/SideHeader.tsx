"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteHeader() {
    const pathname = usePathname();

    return (
        <nav className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
            <Link href="/" className="font-bold text-blue-600 text-base">🚀 API Explorer</Link>
            <Link
                href="/"
                className={`text-sm font-medium transition-colors ${pathname === "/" ? "text-blue-600" : "text-gray-600 hover:text-gray-900"
                    }`}
            >Inicio</Link>
        </nav>
    );
}