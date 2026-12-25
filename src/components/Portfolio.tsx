import { useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Github,
  Twitter,
  Youtube,
  Linkedin,
  Mail,
  BookOpen,
  Star,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Copy,
  Check,
  SlidersHorizontal,
  FileText,
  GitCompare,
  Braces,
  Send
} from "lucide-react";
import Toolbar from "@/components/Toolbar";
import SelfHostedBadge from "@/components/SelfHostedBadge";
import RoomScene from "@/components/room/RoomScene";
import RoomModal from "@/components/room/RoomModal";
import type { PenthouseTheme } from "@/components/room/themes";
import type { RoomObjectId } from "@/data/portfolioData";

const apps = [
  {
    name: "NxtLAP",
    subtitle: "Race Scores & Widgets",
    desc: "Track live results, standings, schedules, and news from 30+ racing series — F1, MotoGP, NASCAR, WEC, IMSA, IndyCar, Super GT, V8 Supercars, WRC, Formula E and more. Includes home screen widgets for quick race countdowns.",
    icon: "/images/nxtlap-icon.jpg",
    url: "https://apps.apple.com/in/app/nxtlap-race-scores-widgets/id6754256034",
    rating: 5.0,
    ratingCount: 1,
    category: "Sports",
    price: "Free",
  },
  {
    name: "Briefly",
    subtitle: "RSS Reader & News",
    desc: "Your daily dose of curated RSS feeds and news, sorted by genre. Add custom feeds, browse by categories like Tech, Science, Business, and more. Clean design, dark mode, zero clutter.",
    icon: "/images/briefly-icon.jpg",
    url: "https://apps.apple.com/in/app/briefly-rss-reader-and-news/id6746949720",
    rating: 5.0,
    ratingCount: 3,
    category: "Magazines & Newspapers",
    price: "Free",
  },
];

const developerTools = [
  {
    id: "diff",
    name: "Diff Checker",
    subtitle: "Side-by-side code difference comparison",
    desc: "Compare syntax-highlighted code snippets with automatic language detection across Swift, TypeScript, Rust, Python, and more.",
    path: "/tools/diff",
    icon: <GitCompare size={18} className="text-[#2997ff]" />,
    badge: "±",
  },
  {
    id: "json",
    name: "JSON Viewer",
    subtitle: "Payload validation and tree inspection",
    desc: "Format, validate, and inspect minified or unformatted JSON payloads with real-time error diagnostics and syntax highlighting.",
    path: "/tools/json",
    icon: <Braces size={18} className="text-[#30d158]" />,
    badge: "{}",
  },
  {
    id: "api",
    name: "API Tester",
    subtitle: "REST API endpoint client",
    desc: "Test REST endpoints with custom HTTP headers, methods (GET, POST, PUT, DELETE), and payload inspection directly from the browser.",
    path: "/tools/api",
    icon: <Send size={18} className="text-[#ff9f0a]" />,
    badge: "API",
  },
];

const navSections = [
  {
    title: "Essentials",
    items: [
      { id: "overview", label: "Overview", type: "article" },
      { id: "declaration", label: "Declaration", type: "article" },
    ],
  },
  {
    title: "Featured Applications",
    items: [
      { id: "apps", label: "NxtLAP", type: "struct" },
      { id: "apps", label: "Briefly", type: "struct" },
      { id: "nxtlap-web", label: "nxtlap.com", type: "struct" },
    ],
  },
  {
    title: "Developer Tools",
    items: [
      { id: "tools-diff", label: "Diff Checker", type: "struct", href: "/tools/diff" },
      { id: "tools-json", label: "JSON Viewer", type: "struct", href: "/tools/json" },
      { id: "tools-api", label: "API Tester", type: "struct", href: "/tools/api" },
    ],
  },
  {
    title: "Open Source Initiatives",
    items: [
      { id: "gsoc", label: "Google Summer of Code", type: "struct" },
      { id: "monal", label: "Monal iOS Client", type: "struct" },
      { id: "prav", label: "Prav — Private Messenger", type: "struct" },
      { id: "xmpp", label: "XMPP Standards Foundation", type: "struct" },
    ],
  },
  {
    title: "Revision History",
    items: [
      { id: "contributions", label: "Merged Pull Requests", type: "article" },
    ],
  },
  {
    title: "Articles & Publications",
    items: [
      { id: "articles", label: "Blog Posts", type: "article" },
    ],
  },
  {
    title: "Community & Connect",
    items: [
      { id: "tweets", label: "Recent Tweets", type: "article" },
      { id: "interests", label: "Technical Interests", type: "article" },
      { id: "seealso", label: "See Also & Contact", type: "article" },
    ],
  },
];

const sampleCode = `import SwiftUI
import XMPP

struct DeveloperProfile {
    let name = "Vaidik"
    let platforms: [Platform] = [.iOS, .macOS, .visionOS]
    let openSource = ["XMPP Standards Foundation", "Monal iOS", "Prav Messenger"]
    let featuredApps = ["NxtLAP", "Briefly", "nxtlap.com"]
    let tools = ["Diff Checker", "JSON Viewer", "API Tester"]
}`;

const Portfolio = () => {
  const [viewMode, setViewMode] = useState<"room" | "list">("room");
  const [theme, setTheme] = useState<PenthouseTheme>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("theme");
      if (param === "artdeco" || param === "tron") return param;
      const saved = localStorage.getItem("penthouse-theme");
      if (saved === "artdeco" || saved === "tron") return saved;
    } catch {
      // ignore storage errors
    }
    return "artdeco";
  });
  const [activeObject, setActiveObject] = useState<RoomObjectId | null>(null);

  const handleChangeTheme = useCallback((next: PenthouseTheme) => {
    setTheme(next);
    try {
      localStorage.setItem("penthouse-theme", next);
    } catch {
      // ignore storage errors
    }
  }, []);
  const [filterQuery, setFilterQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loadTwitterEmbed, setLoadTwitterEmbed] = useState(false);

  const copyCode = useCallback(() => {
    navigator.clipboard.writeText(sampleCode);
    setCopiedCode(true);
    const timer = setTimeout(() => setCopiedCode(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleLoadTwitter = useCallback(() => {
    setLoadTwitterEmbed(true);
    if (!document.getElementById("twitter-wjs")) {
      const script = document.createElement("script");
      script.id = "twitter-wjs";
      script.src = "https://platform.twitter.com/widgets.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const filteredSections = useMemo(() => {
    if (!filterQuery.trim()) return navSections;
    const q = filterQuery.toLowerCase();
    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => item.label.toLowerCase().includes(q)),
      }))
      .filter((section) => section.items.length > 0);
  }, [filterQuery]);

  if (viewMode === "room") {
    return (
      <>
        <RoomScene
          theme={theme}
          activeObject={activeObject}
          onChangeTheme={handleChangeTheme}
          onSelect={setActiveObject}
          onSwitchToList={() => setViewMode("list")}
        />
        <RoomModal theme={theme} activeId={activeObject} onClose={() => setActiveObject(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#07080d] text-[#f5f5f7] flex flex-col font-[-apple-system,BlinkMacSystemFont,'SF_Pro_Text','SF_Pro_Icons','Inter','Helvetica_Neue',Helvetica,Arial,sans-serif]">
      {/* Minimal Header (List View) */}
      <Toolbar
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isSidebarOpen={isSidebarOpen}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
      />
      {/* Main Container */}
      <div className="flex-1 flex max-w-[1400px] w-full mx-auto relative">
        {/* Sticky Left Navigator Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[270px] bg-[#000000] border-r border-[#242426] transform transition-transform duration-200 ease-in-out lg:sticky lg:top-[92px] lg:h-[calc(100vh-92px)] lg:translate-x-0 flex flex-col ${
            isSidebarOpen ? "translate-x-0 pt-24 lg:pt-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          {/* Top back navigation link: < All Technologies */}
          <div className="px-3 pt-3 pb-1">
            <a
              href="#overview"
              className="inline-flex items-center gap-1.5 text-[13px] text-[#86868b] hover:text-[#2997ff] transition-colors py-1"
            >
              <ChevronLeft size={13} className="text-[#86868b]" />
              <span>All Technologies</span>
            </a>
          </div>

          {/* Active Root Technology Pill */}
          <div className="px-3 py-1">
            <div className="w-full px-2.5 py-1.5 rounded-[6px] bg-[#2c2c2e] text-white font-semibold text-[13px] flex items-center">
              <span>Vaidik</span>
            </div>
          </div>

          {/* Scrollable Tree Items */}
          <div className="flex-1 overflow-y-auto px-2 py-2 text-xs space-y-4">
            {filteredSections.map((section) => (
              <div key={section.title} className="space-y-0.5">
                <div className="px-2 py-1 text-[13px] font-semibold text-[#86868b]">
                  {section.title}
                </div>

                <div className="space-y-0.5">
                  {section.items.map((item, idx) =>
                    item.href ? (
                      <Link
                        key={idx}
                        to={item.href}
                        onClick={() => setIsSidebarOpen(false)}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-[5px] text-[13px] text-[#ceced2] hover:text-white hover:bg-[#1c1c1e] transition-colors group"
                      >
                        <ChevronRight size={11} className="text-[#636366] group-hover:text-[#a1a1a6] flex-shrink-0" />
                        <span className="w-[15px] h-[15px] rounded-[2px] border border-[#636366] group-hover:border-[#8e8e93] text-[9px] font-mono font-semibold text-[#86868b] group-hover:text-[#ceced2] flex items-center justify-center flex-shrink-0">
                          S
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    ) : (
                      <a
                        key={idx}
                        href={`#${item.id}`}
                        onClick={() => setIsSidebarOpen(false)}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-[5px] text-[13px] text-[#ceced2] hover:text-white hover:bg-[#1c1c1e] transition-colors group"
                      >
                        {item.type === "struct" ? (
                          <>
                            <ChevronRight size={11} className="text-[#636366] group-hover:text-[#a1a1a6] flex-shrink-0" />
                            <span className="w-[15px] h-[15px] rounded-[2px] border border-[#636366] group-hover:border-[#8e8e93] text-[9px] font-mono font-semibold text-[#86868b] group-hover:text-[#ceced2] flex items-center justify-center flex-shrink-0">
                              S
                            </span>
                          </>
                        ) : (
                          <FileText size={13} className="text-[#86868b] group-hover:text-[#a1a1a6] flex-shrink-0 ml-3.5" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </a>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pinned Bottom Search / Filter Input */}
          <div className="p-3 border-t border-[#242426] bg-[#000000]">
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-[#1c1c1e] border border-[#38383a] rounded-[6px] focus-within:border-[#2997ff] transition-colors">
              <SlidersHorizontal size={13} className="text-[#86868b] flex-shrink-0" />
              <input
                type="text"
                placeholder="Filter"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs text-white placeholder-[#86868b]"
              />
              <span className="px-1.5 py-0.5 rounded bg-[#2c2c2e] border border-[#3a3a3c] text-[10px] text-[#86868b] font-mono leading-none">
                /
              </span>
            </div>
          </div>
        </aside>

        {/* Mobile Backdrop */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Documentation Content Area */}
        <main className="flex-1 min-w-0 px-6 sm:px-10 lg:px-14 py-8 lg:py-10 max-w-4xl">
          {/* Framework Hero Section */}
          <div className="relative mb-10 pb-8 border-b border-[#242426]">
            {/* Top Right Apple Doc Stacked Layers Graphic */}
            <div className="absolute right-0 top-0 hidden sm:block pointer-events-none opacity-80">
              <svg width="140" height="110" viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M100 15L170 50L100 85L30 50L100 15Z"
                  fill="url(#paint0_linear)"
                  fillOpacity="0.8"
                />
                <path
                  d="M30 65L100 100L170 65V80L100 115L30 80V65Z"
                  fill="url(#paint1_linear)"
                  fillOpacity="0.65"
                />
                <path
                  d="M30 95L100 130L170 95V110L100 145L30 110V95Z"
                  fill="url(#paint2_linear)"
                  fillOpacity="0.5"
                />
                <defs>
                  <linearGradient id="paint0_linear" x1="30" y1="15" x2="170" y2="85" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2997ff" />
                    <stop offset="1" stopColor="#0040dd" />
                  </linearGradient>
                  <linearGradient id="paint1_linear" x1="30" y1="65" x2="170" y2="115" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2997ff" />
                    <stop offset="1" stopColor="#0040dd" />
                  </linearGradient>
                  <linearGradient id="paint2_linear" x1="30" y1="95" x2="170" y2="145" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2997ff" />
                    <stop offset="1" stopColor="#0040dd" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="pr-0 sm:pr-36">
              <span className="text-[13px] font-medium text-[#2997ff]">
                Framework
              </span>
              <h1 className="text-4xl sm:text-[46px] font-bold tracking-tight text-white mt-1 mb-3">
                Vaidik
              </h1>
              <p className="text-lg sm:text-[20px] text-[#ceced2] leading-relaxed font-normal">
                I am an iOS & macOS developer, open for interesting projects.
              </p>
            </div>

            {/* Platform Availability Strip */}
            <div className="flex items-center gap-2 flex-wrap mt-5 text-[13px] text-[#ceced2]">
              <span>iOS 17.0+</span>
              <span className="text-[#48484a]">|</span>
              <span>iPadOS 17.0+</span>
              <span className="text-[#48484a]">|</span>
              <span>macOS 14.0+</span>
              <span className="text-[#48484a]">|</span>
              <span>visionOS 1.0+</span>
              <span className="text-[#48484a]">|</span>
              <span>Swift 6.0+</span>
              <span className="text-[#48484a]">|</span>
              <span>Xcode 16.0+</span>
            </div>

            {/* Contact Badges */}
            <div className="flex items-center gap-3 mt-6 flex-wrap text-xs">
              <a
                href="mailto:vaidik50000@gmail.com"
                className="email-silver-shine flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px]"
              >
                <Mail className="w-3.5 h-3.5 text-[#f1f5f9]" /> vaidik50000@gmail.com
              </a>
              <a
                href="https://linkedin.com/in/vaidikxx"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#1c1c1e] border border-[#2c2c2e] text-[#2997ff] hover:text-white hover:border-[#2997ff] transition-colors"
              >
                <Linkedin className="w-3.5 h-3.5" /> LinkedIn
              </a>
              <a
                href="https://github.com/thevaidik"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#1c1c1e] border border-[#2c2c2e] text-[#ceced2] hover:text-white hover:border-[#8e8e93] transition-colors"
              >
                <Github className="w-3.5 h-3.5" /> GitHub
              </a>
            </div>
          </div>

          {/* Overview Section */}
          <section id="overview" className="mb-14 scroll-mt-28">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white mb-4">
              Overview
            </h2>
            <div className="space-y-4 text-[16px] text-[#ceced2] leading-relaxed">
              <p>
                I am an iOS & macOS developer, open for interesting projects. My open source work has been primarily in the{" "}
                <a
                  href="https://xmpp.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2997ff] hover:underline"
                >
                  XMPP Standards Foundation
                </a>{" "}
                / Jabber and similar fully encrypted chat systems and protocols.
              </p>
              <p>
                I have worked on the{" "}
                <a
                  href="https://monal-im.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2997ff] hover:underline"
                >
                  Monal
                </a>{" "}
                iOS client through the Google Summer of Code program, and have been actively contributing to{" "}
                <a
                  href="https://prav.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2997ff] hover:underline"
                >
                  Prav — Private Messenger
                </a>
                .
              </p>
            </div>

            {/* Declaration Swift Code Block */}
            <div id="declaration" className="mt-7 scroll-mt-28">
              <div className="flex items-center justify-between text-xs text-[#86868b] mb-2">
                <span className="font-mono text-[12px]">Swift</span>
                <button
                  onClick={copyCode}
                  className="flex items-center gap-1 text-[#2997ff] hover:text-white transition-colors"
                >
                  {copiedCode ? (
                    <>
                      <Check size={12} className="text-[#30d158]" />
                      <span className="text-[#30d158]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="doc-code-block">
                <pre className="font-mono text-xs sm:text-[13px] overflow-x-auto leading-relaxed">
                  <code>
                    <span className="swift-kw">import</span> <span className="swift-type">SwiftUI</span>{"\n"}
                    <span className="swift-kw">import</span> <span className="swift-type">XMPP</span>{"\n\n"}
                    <span className="swift-kw">struct</span> <span className="swift-type">DeveloperProfile</span> &#123;{"\n"}
                    {"    "}<span className="swift-kw">let</span> <span className="swift-prop">name</span> = <span className="swift-str">"Vaidik"</span>{"\n"}
                    {"    "}<span className="swift-kw">let</span> <span className="swift-prop">platforms</span>: [<span className="swift-type">Platform</span>] = [.<span className="swift-prop">iOS</span>, .<span className="swift-prop">macOS</span>, .<span className="swift-prop">visionOS</span>]{"\n"}
                    {"    "}<span className="swift-kw">let</span> <span className="swift-prop">openSource</span> = [<span className="swift-str">"XMPP Standards Foundation"</span>, <span className="swift-str">"Monal iOS"</span>, <span className="swift-str">"Prav Messenger"</span>]{"\n"}
                    {"    "}<span className="swift-kw">let</span> <span className="swift-prop">featuredApps</span> = [<span className="swift-str">"NxtLAP"</span>, <span className="swift-str">"Briefly"</span>, <span className="swift-str">"nxtlap.com"</span>]{"\n"}
                    {"    "}<span className="swift-kw">let</span> <span className="swift-prop">tools</span> = [<span className="swift-str">"Diff Checker"</span>, <span className="swift-str">"JSON Viewer"</span>, <span className="swift-str">"API Tester"</span>]{"\n"}
                    &#125;
                  </code>
                </pre>
              </div>
            </div>
          </section>

          {/* Topics Section */}
          <section id="topics" className="mb-14">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white mb-6">
              Topics
            </h2>

            {/* Featured Applications */}
            <div id="apps" className="mb-12 scroll-mt-28">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white">
                  Featured Applications
                </h3>
                <img
                  src="/images/app-store-badge.svg"
                  alt="App Store"
                  width={120}
                  height={20}
                  loading="lazy"
                  decoding="async"
                  className="h-5 w-auto opacity-90 invert"
                />
              </div>

              <div className="divide-y divide-[#1f1f21] border-y border-[#1f1f21]">
                {apps.map((app) => (
                  <div key={app.name} className="doc-topic-row flex items-start gap-3.5 py-4">
                    <img
                      src={app.icon}
                      alt={`${app.name} icon`}
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="w-10 h-10 rounded-[10px] shadow-sm border border-[#2c2c2e] flex-shrink-0 mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{app.name}</span>
                          <ExternalLink size={12} className="text-[#86868b]" />
                        </a>
                        <span className="text-xs text-[#86868b] font-medium">{app.price}</span>
                      </div>
                      <p className="text-xs font-medium text-[#86868b] mt-0.5">{app.subtitle}</p>
                      <p className="text-[13px] text-[#ceced2] mt-1 leading-relaxed">{app.desc}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-[#86868b]">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={11}
                              className={i < Math.floor(app.rating) ? "text-[#ffd60a] fill-[#ffd60a]" : "text-[#48484a]"}
                            />
                          ))}
                          <span className="ml-1 text-[#86868b] font-medium">{app.rating} ({app.ratingCount})</span>
                        </div>
                        <span>·</span>
                        <span>{app.category}</span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* nxtlap.com */}
                <div id="nxtlap-web" className="doc-topic-row flex items-start gap-3.5 py-4 scroll-mt-28">
                  <div className="w-10 h-10 rounded-[10px] bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center shadow-sm flex-shrink-0 mt-0.5">
                    <img
                      src="/nxtlap-favicon.ico"
                      alt="nxtlap.com"
                      width={20}
                      height={20}
                      loading="lazy"
                      decoding="async"
                      className="w-5 h-5"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href="https://nxtlap.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>nxtlap.com</span>
                      <ExternalLink size={12} className="text-[#86868b]" />
                    </a>
                    <p className="text-xs font-medium text-[#86868b] mt-0.5">Motorsport news aggregator</p>
                    <p className="text-[13px] text-[#ceced2] mt-1 leading-relaxed">
                      Web platform for racing news & results
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Developer Tools */}
            <div id="tools" className="mb-12 scroll-mt-28">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white">
                  Developer Tools
                </h3>
                <span className="text-xs text-[#86868b] font-mono">Web Utilities</span>
              </div>

              <div className="divide-y divide-[#1f1f21] border-y border-[#1f1f21]">
                {developerTools.map((tool) => (
                  <div key={tool.id} className="doc-topic-row flex items-start gap-3.5 py-4">
                    <div className="w-10 h-10 rounded-[10px] bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      {tool.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <Link
                          to={tool.path}
                          className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span>{tool.name}</span>
                          <ChevronRight size={13} className="text-[#86868b]" />
                        </Link>
                        <span className="text-xs font-mono text-[#86868b] px-2 py-0.5 rounded bg-[#1c1c1e] border border-[#2c2c2e]">
                          {tool.badge}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#86868b] mt-0.5">{tool.subtitle}</p>
                      <p className="text-[13px] text-[#ceced2] mt-1 leading-relaxed">{tool.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Open Source Initiatives */}
            <div id="opensource" className="mb-12 scroll-mt-28">
              <h3 className="text-lg font-semibold text-white mb-3">
                Open Source Initiatives
              </h3>

              <div className="divide-y divide-[#1f1f21] border-y border-[#1f1f21]">
                {/* GSoC */}
                <div id="gsoc" className="doc-topic-row flex items-start gap-3.5 py-4 scroll-mt-28">
                  <div className="w-9 h-9 rounded-lg bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center p-1.5 flex-shrink-0 mt-0.5">
                    <img
                      src="/images/gsoc-star.svg"
                      alt="Google Summer of Code"
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href="https://summerofcode.withgoogle.com/archive/2024/organizations/xmpp-standards-foundation"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Google Summer of Code 2024</span>
                      <ExternalLink size={12} className="text-[#86868b]" />
                    </a>
                    <p className="text-[13px] text-[#ceced2] mt-0.5">
                      Contributor at XMPP Standards Foundation — Worked on Monal iOS XMPP client
                    </p>
                  </div>
                </div>

                {/* Monal */}
                <div id="monal" className="doc-topic-row flex items-start gap-3.5 py-4 scroll-mt-28">
                  <div className="w-9 h-9 rounded-lg bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center text-[#2997ff] text-sm font-bold flex-shrink-0 mt-0.5">
                    M
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href="https://monal-im.org"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Monal iOS Client</span>
                      <ExternalLink size={12} className="text-[#86868b]" />
                    </a>
                    <p className="text-[13px] text-[#ceced2] mt-0.5">
                      Modern XMPP chat client for iOS and macOS
                    </p>
                  </div>
                </div>

                {/* Prav */}
                <div id="prav" className="doc-topic-row flex items-start gap-3.5 py-4 scroll-mt-28">
                  <div className="w-9 h-9 rounded-lg bg-[#0e2a1d] border border-[#1b5e3a] flex items-center justify-center text-[#30d158] text-sm font-bold flex-shrink-0 mt-0.5">
                    P
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href="https://prav.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Prav — Private Messenger</span>
                      <ExternalLink size={12} className="text-[#86868b]" />
                    </a>
                    <p className="text-[13px] text-[#ceced2] mt-0.5">
                      Active contributor — XMPP-based encrypted messaging app for iOS
                    </p>
                  </div>
                </div>

                {/* XMPP */}
                <div id="xmpp" className="doc-topic-row flex items-start gap-3.5 py-4 scroll-mt-28">
                  <div className="w-9 h-9 rounded-lg bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center p-1.5 flex-shrink-0 mt-0.5">
                    <img
                      src="https://xmpp.org/images/logos/xmpp-logo.svg"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/images/xmpp-logo.svg";
                      }}
                      alt="XMPP"
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href="https://xmpp.org"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>XMPP Standards Foundation</span>
                      <ExternalLink size={12} className="text-[#86868b]" />
                    </a>
                    <p className="text-[13px] text-[#ceced2] mt-0.5">
                      Open communication protocol — Jabber / fully encrypted chat systems
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Merged Contributions */}
            <div id="contributions" className="mb-12 scroll-mt-28">
              <h3 className="text-lg font-semibold text-white mb-1">
                Open Source: Recent merged contributions
              </h3>
              <p className="text-xs text-[#86868b] mb-3">Revision history across open source repositories</p>

              <div className="border border-[#242426] rounded-lg overflow-hidden bg-[#161617]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#1c1c1e] border-b border-[#242426] text-[#86868b] font-medium">
                      <th className="py-2.5 px-3.5 font-mono">Repo</th>
                      <th className="py-2.5 px-3.5">Contribution</th>
                      <th className="py-2.5 px-3.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242426]">
                    {[
                      { repo: "prav/prav-ios", title: "adding prav server and boarding" },
                      { repo: "prav/prav-ios", title: "autoDownloadSettings rewrite #1033" },
                      { repo: "monal-im/Monal", title: "Monal Onboarding #1083" },
                      { repo: "monal-im/Monal", title: "Rewrite privacy settings UI #993 #1021" },
                      { repo: "monal-im/Monal", title: "adding icons in privacy settings #1037" },
                    ].map((item, i) => (
                      <tr key={i} className="hover:bg-[#1c1c1e]/60 transition-colors">
                        <td className="py-2.5 px-3.5 font-mono text-[#86868b] whitespace-nowrap">{item.repo}</td>
                        <td className="py-2.5 px-3.5 text-[#f5f5f7] font-normal">{item.title}</td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#122e1b] text-[#30d158] border border-[#1d6f34]">
                            MERGED
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Blog Posts */}
            <div id="articles" className="mb-12 scroll-mt-28">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white">
                  Blog Posts
                </h3>
                <a
                  href="https://medium.com/@thevaidik"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#2997ff] hover:underline"
                >
                  Read more on Medium →
                </a>
              </div>

              <div className="divide-y divide-[#1f1f21] border-y border-[#1f1f21]">
                {[
                  {
                    title: "Google Summer Of Code (GSoC) — My experience #2 — midterm evaluations @ XMPP standards foundation",
                    date: "Jul 31, 2024",
                    url: "https://thevaidik.medium.com/google-summer-of-code-gsoc-my-experience-2-midterm-evaluations-xmpp-standards-foundation-3be8b27dc653",
                    claps: 52,
                  },
                  {
                    title: "Google Summer Of Code (GSoC) — My experience #1 @ XMPP standards foundation",
                    date: "Jun 25, 2024",
                    url: "https://thevaidik.medium.com/google-summer-of-code-gsoc-my-experience-1-xmpp-standards-foundation-da781ac95560",
                    claps: 52,
                  },
                ].map((post, i) => (
                  <div key={i} className="doc-topic-row flex items-start gap-3 py-4">
                    <div className="flex-1 min-w-0">
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1 leading-snug"
                      >
                        <span>{post.title}</span>
                        <ExternalLink size={12} className="text-[#86868b] flex-shrink-0" />
                      </a>
                      <div className="flex items-center gap-2 mt-1 text-xs text-[#86868b]">
                        <span>{post.date}</span>
                        <span>·</span>
                        <span>👏 {post.claps} claps</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Tweets */}
            <div id="tweets" className="mb-12 scroll-mt-28">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Twitter size={16} className="text-[#2997ff]" />
                  <span>Recent Tweets</span>
                </h3>
                <a
                  href="https://twitter.com/thevaidik_"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#2997ff] hover:underline"
                >
                  Follow @thevaidik_ →
                </a>
              </div>

              {loadTwitterEmbed ? (
                <div className="border border-[#242426] rounded-lg p-2 bg-[#161617] overflow-hidden">
                  <a
                    className="twitter-timeline"
                    data-theme="dark"
                    data-height="350"
                    data-chrome="noheader nofooter noborders transparent"
                    href="https://twitter.com/thevaidik_"
                  >
                    Loading tweets...
                  </a>
                </div>
              ) : (
                <div className="border border-[#242426] rounded-lg p-5 bg-[#161617] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <div className="text-sm font-semibold text-white flex items-center gap-2 justify-center sm:justify-start">
                      <span>Vaidik</span>
                      <span className="text-xs font-normal text-[#86868b]">@thevaidik_</span>
                    </div>
                    <p className="text-xs text-[#a1a1a6]">
                      Updates on iOS & macOS development, Swift, open source protocols, and products.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={handleLoadTwitter}
                      className="px-3 py-1.5 rounded-[6px] bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-[#38383a] text-xs font-medium text-[#2997ff] transition-colors"
                    >
                      Load Interactive Timeline
                    </button>
                    <a
                      href="https://twitter.com/thevaidik_"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-[6px] bg-[#0071e3] hover:bg-[#0077ed] text-xs font-medium text-white transition-colors"
                    >
                      View on X
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Interests */}
            <div id="interests" className="mb-12 scroll-mt-28">
              <h3 className="text-lg font-semibold text-white mb-2">
                Interests
              </h3>
              <p className="text-[14px] text-[#ceced2] leading-relaxed">
                iOS Development · macOS Development · Rust Programming · Consciousness & Bicameral Mind · Space Exploration
              </p>
            </div>
          </section>

          {/* See Also / Connect Section */}
          <section id="seealso" className="mb-14 scroll-mt-28">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white mb-4">
              See Also
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { name: "GitHub", url: "https://github.com/thevaidik", icon: <Github size={14} /> },
                { name: "Twitter", url: "https://twitter.com/thevaidik_", icon: <Twitter size={14} /> },
                { name: "YouTube", url: "https://www.youtube.com/@thevaidik_", icon: <Youtube size={14} /> },
                { name: "LinkedIn", url: "https://linkedin.com/in/vaidikxx", icon: <Linkedin size={14} /> },
                { name: "Medium", url: "https://medium.com/@thevaidik", icon: <BookOpen size={14} /> },
                { name: "Email", url: "mailto:vaidik50000@gmail.com", icon: <Mail size={14} /> },
              ].map((link) => {
                const isEmail = link.name === "Email";
                return (
                  <a
                    key={link.name}
                    href={link.url}
                    target={isEmail ? undefined : "_blank"}
                    rel={isEmail ? undefined : "noopener noreferrer"}
                    className={
                      isEmail
                        ? "email-silver-shine flex items-center gap-2.5 p-3 rounded-lg text-xs"
                        : "flex items-center gap-2.5 p-3 rounded-lg border border-[#242426] bg-[#161617] hover:border-[#2997ff]/50 hover:bg-[#1c1c1e] transition-all text-xs text-[#ceced2]"
                    }
                  >
                    <span className={isEmail ? "text-[#f1f5f9]" : "text-[#86868b]"}>
                      {link.icon}
                    </span>
                    <span className={`font-medium ${isEmail ? "text-[#f8fafc]" : "text-[#2997ff]"}`}>
                      {link.name}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>

          {/* DocC Footer */}
          <footer className="pt-6 border-t border-[#242426] text-xs text-[#86868b] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              Open to collaboration.{" "}
              <a
                href="mailto:vaidik50000@gmail.com"
                className="text-[#ceced2] underline hover:text-[#2997ff] transition-colors"
              >
                Get in touch →
              </a>
            </div>
            <div className="text-[#636366]">
              Copyright © 2026 Vaidik. All rights reserved.
            </div>
          </footer>
        </main>
      </div>

      {/* Self-Hosted Infrastructure Corner Disclaimer (List View only; Room Mode shows it on the suspended Gallery Frame) */}
      <SelfHostedBadge />
    </div>
  );
};

export default Portfolio;
