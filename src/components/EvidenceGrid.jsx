import EvidenceCard from "./EvidenceCard";
import { getPageBounds } from "../data/evidencePagination";

export default function EvidenceGrid({ clips, page, pageSize = 6 }) {
  const { startIdx } = getPageBounds(clips, page, pageSize);
  const visibleItems = clips.slice(startIdx, startIdx + pageSize);

  if (visibleItems.length === 0) {
    return <p className="evidence-empty">No evidence records to display.</p>;
  }

  return (
    <ul className="evidence-grid" role="list" aria-label="Evidence records">
      {visibleItems.map((clip) => (
        <li key={clip._id}>
          <EvidenceCard clip={clip} />
        </li>
      ))}
    </ul>
  );
}
