import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/lib/auth/auth-context";

export const metadata: Metadata = {
  title: "ZAIL – Sailing Regatta Management Platform",
  description: "Modern platform for sailing regattas (One-Design, Yardstick, Sailing League) with decentralized Race Control (RCO), live flagpole signals, and scoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased selection:bg-sky-500 selection:text-slate-900">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
          <footer className="border-t border-slate-300 bg-slate-50/80 py-8 text-center text-xs text-slate-500">
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-600">ZAIL Sailing Platform</span>
                <span>•</span>
                <span>One-Design Fleet Racing • Yardstick • Sailing League</span>
              </div>
              <div className="text-slate-500 font-mono">
                Powered by Next.js &amp; Supabase
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
