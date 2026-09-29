import { Link } from "react-router-dom";
import { PanelLeft, Search } from "lucide-react";

interface ToolbarProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

const Toolbar = ({ onToggleSidebar, isSidebarOpen }: ToolbarProps) => {
  return (
    <header className="sticky top-0 z-50 w-full bg-[#000000]">
      {/* 1. Apple Global Navigation Bar (developer.apple.com) */}
      <div className="w-full bg-[#161617] border-b border-[#272729] text-[12px] text-[#ceced2]">
        <div className="max-w-[1440px] mx-auto px-4 h-11 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-1.5 text-white font-medium hover:text-[#2997ff] transition-colors"
            >
              <span className="text-[16px] leading-none select-none"></span>
              <span className="font-semibold tracking-tight text-[13px]">Developer</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-[#a1a1a6] text-[12px]">
              <span className="hover:text-white cursor-pointer transition-colors">Get Started</span>
              <span className="hover:text-white cursor-pointer transition-colors">Platforms</span>
              <span className="hover:text-white cursor-pointer transition-colors">Technologies</span>
              <span className="hover:text-white cursor-pointer transition-colors">Community</span>
              <span className="text-white font-medium">Documentation</span>
              <span className="hover:text-white cursor-pointer transition-colors">Downloads</span>
              <span className="hover:text-white cursor-pointer transition-colors">Support</span>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <button
              className="text-[#a1a1a6] hover:text-white transition-colors p-1"
              title="Search Apple Developer"
              aria-label="Search"
            >
              <Search size={14} />
            </button>
            <a
              href="https://developer.apple.com"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-[12px] font-medium transition-colors"
            >
              Sign In
            </a>
          </div>
        </div>
      </div>

      {/* 2. Apple Documentation Sub-header (h-12 / 48px) */}
      <div className="w-full bg-[#000000] border-b border-[#242426] px-4 h-12 flex items-center">
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleSidebar}
              className={`p-1.5 rounded text-[#a1a1a6] hover:text-white hover:bg-[#1c1c1e] transition-colors lg:hidden ${
                isSidebarOpen ? "bg-[#1c1c1e] text-white" : ""
              }`}
              title="Toggle Navigator"
              aria-label="Toggle Navigator"
            >
              <PanelLeft size={16} />
            </button>

            <div className="flex items-center gap-2">
              <PanelLeft size={16} className="text-[#86868b] flex-shrink-0" />
              <span className="text-white font-semibold text-[15px] tracking-tight">Documentation</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[12px]">
            <span className="text-[#86868b]">Language:</span>
            <span className="text-white font-medium">Swift</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Toolbar;
