import { useEffect, useState } from "react";
import Head from "next/head";

interface LoadingProgress {
  phase: "checking" | "ready" | "error";
  message?: string;
  showError: boolean;
}

export default function LoadingPage() {
  const [progress, setProgress] = useState<LoadingProgress>({
    phase: "checking",
    showError: false,
  });

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        // Fase 1: Periksa konfigurasi environment dasar
        if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
          throw new Error("Konfigurasi Convex belum lengkap");
        }
        if (!process.env.NEXT_PUBLIC_CONVEX_SITE_URL) {
          throw new Error("NEXT_PUBLIC_CONVEX_SITE_URL belum disetel");
        }

        // Fase 2: Periksa session aktif (server-side check via convex)
        const convexClient = require("./../lib/convexServer").convexClient;
        const sessionResult: any = await convexClient.query(
          /* api.session */ ({ token: undefined }) => ({ token: undefined }),
          { token: undefined }
        );

        if (sessionResult) {
          // Session valid - progress ready, biarkan routing lanjut
          setProgress({ phase: "ready", showError: false });
        } else {
          // Tidak ada session - progress ready, lanjut ke login
          setProgress({ phase: "ready", showError: false });
        }
      } catch (err) {
        console.error("[LoadingPage]", err);
        if (mounted) {
          setProgress({
            phase: "error",
            message: err instanceof Error ? err.message : "Error tidak diketahui",
            showError: true,
          });
        }
      }
    }

    init();

    return () => {
      mounted = false;
    };
  }, []);

  const { phase, message, showError } = progress;

  if (phase === "error") {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
        <div className="bg-slate-800/90 rounded-xl p-6 max-w-sm w-full text-center shadow-xl">
          <h2 className="text-xl font-bold text-red-400 mb-3">Error</h2>
          <p className="text-slate-300 mb-6">{message}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition"
          >
            Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
      <div className="bg-slate-800/90 rounded-xl p-8 max-w-md w-full text-center shadow-2xl border border-white/10">
        {/* Logo/Identitas */}
        <div className="mx-auto mb-6">
          <svg
            className="block mx-auto mb-4 h-16 w-16 text-blue-500"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2Zm.991 8.516l.152.272.094.168.05.089.027.045.015.024-.05.089-.027.045-.152.272-.094.168-.05-.089-.015.024-.094-.168-.152-.272L12 9.066 11.009 7.788l-.001-.001-.14-.252-.078-.14-.025-.044-.014-.023a.75.75 0 0 0-.66-.58l-.15-.28-.25-.465a.75.75 0 0 0-.71-.29l-.15.02-.154-.282-.085-.152a.75.75 0 0 0-.59-.38l-.096.173-.123-.222-.06.109-.03.055a.75.75 0 0 0-.11.5l.075.133.106.188.06.109.03.055a.75.75 0 0 0 .11.5l-.06-.109-.03-.055a.75.75 0 0 0-.59.38l-.085.152-.154.282-.15.28-.123.222a.75.75 0 0 0 .05.173l.096-.173-.25.465a.75.75 0 0 0-.71.29l-.25-.465-.094.168-.05.089a.75.75 0 0 0-.29.59l.027.045.152-.272-.094.168-.05.089-.015.024.05.089.027.045.152.272.094.168.05.089.015.024.094.168.152.272Z"/>
          </svg>
        </div>

        {/* Progress Indikator */}
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-500 mx-auto mb-6"></div>

        {/* Pesan Status */}
        <p className="text-slate-400 text-sm mb-8">SINBAR sedang memuat...</p>

        {/* Animasi loading berdetonasa halus */}
        <div className="grid grid-cols-3 gap-2 justify-center mb-8">
          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
        </div>

        {message && (
          <p className="mt-4 text-sm text-red-300">{message}</p>
        )}
      </div>
    </main>
  );
}
