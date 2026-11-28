'use client'

import { useRouter } from "next/navigation";
import { useState } from "react";
import SavedApisSection from "@/app/components/ui/SavedApisSection";
import ExampleApis from "@/app/components/ui/ExampleApis";

export default function Home() {
  const [targetUrl, setTargetUrl] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) return;

    router.push(`/apis/custom?url=${encodeURIComponent(targetUrl.trim())}`);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto py-2">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-gray-900">Explorador de APIs</h1>
        <p className="text-gray-600 text-sm">
          Pega cualquier enlace que devuelva JSON, míralo de forma visual y guarda las APIs que te interesen para volver a ellas.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="font-semibold text-gray-900 text-base">Explorar una API</h2>
            <p className="text-xs text-gray-500">Introduce una URL y la consultamos a través del servidor.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Servidor Activo
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center bg-gray-50 rounded-xl border border-gray-200 px-3 focus-within:border-blue-500 focus-within:bg-white transition-all">
              <span className="text-xs font-bold text-blue-600 font-mono mr-2 bg-blue-50 px-2 py-1 rounded">GET</span>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://api.ipify.org?format=json"
                required
                className="w-full bg-transparent py-2.5 text-sm text-gray-900 font-mono focus:outline-none placeholder:text-gray-400"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition-colors shrink-0 shadow-sm cursor-pointer"
            >
              Probar API →
            </button>
          </div>
        </form>
      </div>

      <div className="mt-10 pt-10 border-t border-gray-200 space-y-12">
        <SavedApisSection />
        <ExampleApis />
      </div>
    </div>
  );
}