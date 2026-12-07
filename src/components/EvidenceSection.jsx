import { useState } from "react";
import EvidenceGrid from "./EvidenceGrid";
import { getPageBounds } from "../data/evidencePagination";
import { useEvidenceMcp } from "../hooks/useEvidenceMcp";

export default function EvidenceSection({ clips, pageSize = 6 }) {
  useEvidenceMcp();
  const [requestedPage, setRequestedPage] = useState(1);
  const { currentPage, totalPages } = getPageBounds(clips, requestedPage, pageSize);

  return (
    <div className="evidence-section">
      <p className="evidence-notice">All records are synthetic demo data.</p>
      <EvidenceGrid clips={clips} page={currentPage} pageSize={pageSize} />
      <nav className="evidence-pagination" aria-label="Evidence pagination">
        <button
          type="button"
          aria-label="Previous evidence page"
          disabled={currentPage === 1}
          onClick={() => setRequestedPage(currentPage - 1)}
        >
          Previous
        </button>
        <p aria-live="polite" aria-atomic="true">
          Page {currentPage} of {totalPages}
        </p>
        <button
          type="button"
          aria-label="Next evidence page"
          disabled={currentPage === totalPages}
          onClick={() => setRequestedPage(currentPage + 1)}
        >
          Next
        </button>
      </nav>
    </div>
  );
}
