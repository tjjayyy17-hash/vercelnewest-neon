import { SAMPLE_CONTRACT_ID } from "./lib/moonshot";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="home-card">
        <h1>Moonshot social card app</h1>
        <p>
          Open a vote URL to render server-side Twitter/X metadata and a dynamic Open Graph image.
        </p>
        <div className="actions">
          <a className="button" href={`/vote/${SAMPLE_CONTRACT_ID}`}>
            Open sample vote
          </a>
          <a className="button secondary" href={`/api/og?ca=${SAMPLE_CONTRACT_ID}&v=6`}>
            Open sample image
          </a>
        </div>
      </section>
    </main>
  );
}
