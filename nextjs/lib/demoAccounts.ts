import type { RoleMode } from "./lmsTypes";

export interface DemoAccount {
  label: string;
  name: string;
  identifier: string;
  email: string;
  password: string;
  role: RoleMode;
}

/**
 * Akun demo untuk mencoba semua peran di aplikasi.
 * Kredensial ini hanya untuk pengujian, bukan autentikasi produksi.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: "Super Admin",
    name: "Super Admin SIFORA",
    identifier: "admin",
    email: "admin@sinbar.local",
    password: "demo",
    role: "admin",
  },
  {
    label: "Guru",
    name: "Budi Santoso, S.Kom.",
    identifier: "198701152010011001",
    email: "budi.santoso@sinbar.local",
    password: "demo",
    role: "guru",
  },
  {
    label: "Siswa",
    name: "Alya Putri",
    identifier: "261001",
    email: "alya.putri@sinbar.local",
    password: "demo",
    role: "siswa",
  },
];

export function authenticateDemoAccount(
  email: string,
  password: string,
): DemoAccount | null {
  const normalizedEmail = email.trim().toLowerCase();
  return (
    DEMO_ACCOUNTS.find(
      (account) =>
        account.email === normalizedEmail && account.password === password,
    ) ?? null
  );
}
