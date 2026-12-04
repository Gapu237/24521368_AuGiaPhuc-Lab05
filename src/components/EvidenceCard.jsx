export default function EvidenceCard({ clip }) {
  return (
    <article className="evidence-card">
      <p className="evidence-player">{clip.player}</p>
      <h3>{clip.title}</h3>
      <p>{clip.description}</p>
    </article>
  );
}
