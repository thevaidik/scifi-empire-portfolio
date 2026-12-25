import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Braces, ChevronDown, GitCompare, Send, Wrench } from "lucide-react";

interface ToolbarProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  viewMode?: "room" | "list";
  onChangeViewMode?: (mode: "room" | "list") => void;
}

const toolLinks = [
  { to: "/tools/diff", label: "Diff Checker", desc: "Side-by-side code diff", icon: GitCompare, color: "text-[#2997ff]" },
  { to: "/tools/json", label: "JSON Viewer", desc: "Format & validate JSON", icon: Braces, color: "text-[#30d158]" },
  { to: "/tools/api", label: "API Tester", desc: "Send REST requests", icon: Send, color: "text-[#ff9f0a]" },
];

const Toolbar = ({ viewMode, onChangeViewMode }: ToolbarProps) => {
  const { pathname } = useLocation();
  const [toolsOpen, setToolsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isToolRoute = pathname.startsWith("/tools/");
  const activeTool = toolLinks.find((t) => t.to === pathname);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setToolsOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#07080d]/95 border-b border-[#1d202b]">
      <div className="relative max-w-[1440px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Left: Minimal Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2 text-white hover:text-[#f2d692] transition-colors flex-shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-[#f2d692]" />
            <span className="font-semibold tracking-[0.2em] text-xs uppercase font-serif">
              Vaidik
            </span>
          </Link>

          {isToolRoute && activeTool && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#86868b] min-w-0">
              <span className="text-[#3a3f50]">/</span>
              <span className="text-[#e5e5ea] font-medium truncate">{activeTool.label}</span>
            </div>
          )}
        </div>

        {/* Center: Prominent Room | Portfolio Switcher */}
        {onChangeViewMode && viewMode ? (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 p-1 rounded-full bg-[#11131a] border border-[#2c3242]"
            role="tablist"
            aria-label="View mode"
          >
            <button
              role="tab"
              aria-selected={viewMode === "room"}
              onClick={() => onChangeViewMode("room")}
              className={`px-5 sm:px-6 py-1.5 rounded-full text-xs sm:text-[13px] transition-colors ${
                viewMode === "room"
                  ? "bg-[#241e14] text-[#f5ebd6] font-semibold"
                  : "text-[#9ca3af] hover:text-white font-medium"
              }`}
            >
              Room
            </button>
            <button
              role="tab"
              aria-selected={viewMode === "list"}
              onClick={() => onChangeViewMode("list")}
              className={`px-5 sm:px-6 py-1.5 rounded-full text-xs sm:text-[13px] transition-colors ${
                viewMode === "list"
                  ? "bg-[#241e14] text-[#f5ebd6] font-semibold"
                  : "text-[#9ca3af] hover:text-white font-medium"
              }`}
            >
              Portfolio
            </button>
          </div>
        ) : null}

        {/* Right: Tools Dropdown (and back link on tool routes) */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setToolsOpen((o) => !o)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                isToolRoute || toolsOpen
                  ? "bg-[#1a1f2e] border-[#2997ff]/60 text-white"
                  : "bg-[#11131a] border-[#232836] text-[#ceced2] hover:border-[#3d465c] hover:text-white"
              }`}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
            >
              <Wrench size={13} className={isToolRoute ? "text-[#2997ff]" : "text-[#86868b]"} />
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown
                size={12}
                className={`text-[#86868b] transition-transform ${toolsOpen ? "rotate-180" : ""}`}
              />
            </button>

            {toolsOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0f1118] border border-[#282d3d] shadow-2xl p-1.5 z-50"
              >
                {toolLinks.map((tool) => {
                  const Icon = tool.icon;
                  const active = pathname === tool.to;
                  return (
                    <Link
                      key={tool.to}
                      to={tool.to}
                      role="menuitem"
                      onClick={() => setToolsOpen(false)}
                      className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg transition-colors ${
                        active ? "bg-[#1b2234] text-white" : "hover:bg-[#171b26] text-[#ceced2]"
                      }`}
                    >
                      <Icon size={15} className={`${tool.color} mt-0.5 flex-shrink-0`} />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white">{tool.label}</div>
                        <div className="text-[11px] text-[#7c8497]">{tool.desc}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {isToolRoute && (
            <Link
              to="/"
              className="px-3 py-1.5 rounded-full bg-[#11131a] border border-[#232836] hover:border-[#3d465c] text-xs text-[#ceced2] hover:text-white transition-colors"
            >
              ← Room
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Toolbar;
