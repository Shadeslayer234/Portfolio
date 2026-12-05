import { FilmSet } from "@/components/FilmSet";

export default function Home() {
  return (
    <>
      <noscript>
        <p style={{ padding: 24, fontFamily: "system-ui" }}>
          The film set needs JavaScript. <a href="/simple">Open the simple view</a>.
        </p>
      </noscript>
      <FilmSet />
    </>
  );
}
