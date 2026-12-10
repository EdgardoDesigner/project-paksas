import { useEffect } from "react";
import { useRouter } from "next/router";

// Halaman guru sebenarnya ada di "/" (index). Route /guru dipertahankan
// sebagai alias agar tautan/bookmark lama tidak berakhir 404.
export default function GuruRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return null;
}
