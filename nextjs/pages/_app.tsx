import type { AppProps } from "next/app";
import Head from "next/head";
import "../css/globals.css";
import "../css/sifora-lms.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/sifora.svg" type="image/svg+xml" />
        {/* Fonts (Plus Jakarta Sans + Material Symbols) are served locally from
            /public/fonts so icons and typography keep working fully offline. */}
      </Head>
      <Component {...pageProps} />
    </>
  );
}
