import Head from "next/head";
import AdminWorkspace from "../components/AdminWorkspace";
import { getRequestUser, homeForRole } from "../lib/serverAuth";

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

export async function getServerSideProps(context: { req: import("http").IncomingMessage }) {
  const user = await getRequestUser(context.req);
  if (!user) return { redirect: { destination: "/login?next=%2Fadmin", permanent: false } };
  if (user.role !== "admin") return { redirect: { destination: homeForRole(user.role), permanent: false } };
  return { props: {} };
}

