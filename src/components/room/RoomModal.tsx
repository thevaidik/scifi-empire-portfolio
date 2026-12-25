import { useEffect } from "react";
import { X } from "lucide-react";
import { roomMeta, type RoomObjectId } from "@/data/portfolioData";
import { renderObjectPanel } from "./ObjectPanels";
import { themes, type PenthouseTheme } from "./themes";

interface RoomModalProps {
  theme: PenthouseTheme;
  activeId: RoomObjectId | null;
  onClose: () => void;
}

const RoomModal = ({ theme, activeId, onClose }: RoomModalProps) => {
  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, onClose]);

  if (!activeId) return null;

  const meta = roomMeta.find((m) => m.id === activeId);
  const cfg = themes[theme];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta?.label || "Portfolio details"}
    >
      <div
        className={`w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl ${cfg.modalBg} border ${cfg.modalBorder} shadow-2xl overflow-hidden room-modal-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between px-5 py-3.5 ${cfg.modalHeaderBg} border-b ${cfg.modalHeaderBorder}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`px-2 py-0.5 rounded ${cfg.badgeBg} border ${cfg.badgeBorder} text-[10px] font-mono uppercase tracking-[0.14em] ${cfg.badgeText}`}
            >
              {meta?.prop}
            </span>
            <h2 className="text-[15px] font-semibold text-[#f5f5f7] tracking-wide truncate">
              {meta?.label}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9ca3af] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close panel"
            title="Close (Esc)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {renderObjectPanel(activeId)}
        </div>
      </div>
    </div>
  );
};

export default RoomModal;
