import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "./components/ui/SideHeader";

export const metadata: Metadata = {
  title: "API Explorer",
  description: "Explora cualquier API pública en una vista visual: tarjetas, imágenes y datos relacionados.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-gray-50 text-gray-900">
        <header className="bg-white border-b border-gray-200">
          <SiteHeader />
        </header>
        <main className="flex-1 max-w-5xl w-full mx-auto p-6">
          {children}
        </main>

      </body>
    </html>
  );
}
