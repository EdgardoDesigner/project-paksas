import Head from "next/head";
import AdminWorkspace from "../components/AdminWorkspace";

export default function AdminPage() {
  return (
    <>
      <Head>
        <title>SIFORA LMS — Super Admin</title>
        <meta name="description" content="Panel Super Admin SIFORA LMS untuk mengelola kelas, pengguna, dan data sistem." />
      </Head>
      <AdminWorkspace />
    </>
  );
}

