import { useAppDispatch } from "../context/useAppDispatch";
import { useAppState } from "../context/useAppState";
import EvidenceSection from "../components/EvidenceSection";
import ReelsSection from "../components/ReelsSection";
import ChatSection from "../components/ChatSection";
import { evidenceClips } from "../data/evidenceClips";

const tabs = [
  { id: "evidence", label: "Evidence" },
  { id: "reels", label: "Reels" },
  { id: "chat", label: "Chat" }
];

export default function Dashboard() {
  const { activeTab } = useAppState();
  const dispatch = useAppDispatch();
  const activeSection = tabs.find(({ id }) => id === activeTab);

  return (
    <div className="dashboard">
      <h1>#JusticeForHimassTanVuu</h1>
      <nav className="dashboard-nav" aria-label="Dashboard sections">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            aria-controls="dashboard-section"
            onClick={() => dispatch({ type: "SET_ACTIVE_TAB", payload: id })}
          >
            {label}
          </button>
        ))}
      </nav>
      <section
        className="dashboard-section"
        id="dashboard-section"
        aria-labelledby="dashboard-section-title"
      >
        <h2 id="dashboard-section-title">{activeSection.label}</h2>
        {activeTab === "evidence" && <EvidenceSection clips={evidenceClips} />}
        {activeTab === "reels" && <ReelsSection />}
        {activeTab === "chat" && <ChatSection />}
      </section>
    </div>
  );
}
