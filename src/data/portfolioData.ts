export type RoomObjectId =
  | "resume"
  | "apps"
  | "tools"
  | "bookshelf"
  | "server"
  | "opensource"
  | "contributions"
  | "interests"
  | "tweets"
  | "contact";

export interface FeaturedApp {
  name: string;
  subtitle: string;
  desc: string;
  icon: string;
  url: string;
  rating: number;
  ratingCount: number;
  category: string;
  price: string;
}

export interface WebPlatform {
  name: string;
  subtitle: string;
  desc: string;
  icon: string;
  url: string;
}

export interface DeveloperTool {
  id: "diff" | "json" | "api";
  name: string;
  subtitle: string;
  desc: string;
  path: string;
  badge: string;
  accent: string;
}

export interface OpenSourceItem {
  id: string;
  name: string;
  desc: string;
  url: string;
  logo?: string;
  fallbackLogo?: string;
  monogram?: string;
  monogramClass?: string;
}

export interface MergedPR {
  repo: string;
  title: string;
}

export interface BlogPost {
  title: string;
  date: string;
  url: string;
  claps: number;
}

export interface SocialLink {
  id: "github" | "twitter" | "youtube" | "linkedin" | "medium" | "email";
  name: string;
  url: string;
  handle: string;
}

export const profile = {
  name: "Vaidik",
  frameworkTag: "Framework",
  tagline: "I am an iOS & macOS developer, and I massively value the Swift ecosystem.",
  platforms: [
    "iOS 17.0+",
    "iPadOS 17.0+",
    "macOS 14.0+",
    "visionOS 1.0+",
    "Swift 6.0+",
    "Xcode 16.0+",
  ],
  emails: ["vaidik50000@gmail.com"],
  swiftSnippet: `import SwiftUI
import XMPP

struct DeveloperProfile {
    let name = "Vaidik"
    let platforms: [Platform] = [.iOS, .macOS, .visionOS]
    let openSource = ["XMPP Standards Foundation", "Monal iOS", "Prav Messenger"]
    let featuredApps = ["NxtLAP", "Briefly", "nxtlap.com"]
    let tools = ["Diff Checker", "JSON Viewer", "API Tester"]
}`,
};

export const apps: FeaturedApp[] = [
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

export const webPlatforms: WebPlatform[] = [
  {
    name: "nxtlap.com",
    subtitle: "Motorsport news aggregator",
    desc: "Web platform for racing news & results",
    icon: "/nxtlap-favicon.ico",
    url: "https://nxtlap.com",
  },
];

export const developerTools: DeveloperTool[] = [
  {
    id: "diff",
    name: "Diff Checker",
    subtitle: "Side-by-side code difference comparison",
    desc: "Compare syntax-highlighted code snippets with automatic language detection across Swift, TypeScript, Rust, Python, and more.",
    path: "/tools/diff",
    badge: "±",
    accent: "#2997ff",
  },
  {
    id: "json",
    name: "JSON Viewer",
    subtitle: "Payload validation and tree inspection",
    desc: "Format, validate, and inspect minified or unformatted JSON payloads with real-time error diagnostics and syntax highlighting.",
    path: "/tools/json",
    badge: "{}",
    accent: "#30d158",
  },
  {
    id: "api",
    name: "API Tester",
    subtitle: "REST API endpoint client",
    desc: "Test REST endpoints with custom HTTP headers, methods (GET, POST, PUT, DELETE), and payload inspection directly from the browser.",
    path: "/tools/api",
    badge: "API",
    accent: "#ff9f0a",
  },
];

export const openSourceInitiatives: OpenSourceItem[] = [
  {
    id: "gsoc",
    name: "Google Summer of Code 2024",
    desc: "Contributor at XMPP Standards Foundation — Worked on Monal iOS XMPP client",
    url: "https://summerofcode.withgoogle.com/archive/2024/organizations/xmpp-standards-foundation",
    logo: "/images/gsoc-star.svg",
  },
  {
    id: "monal",
    name: "Monal iOS Client",
    desc: "Modern XMPP chat client for iOS and macOS",
    url: "https://monal-im.org",
    monogram: "M",
    monogramClass: "bg-[#1c1c1e] border-[#2c2c2e] text-[#2997ff]",
  },
  {
    id: "prav",
    name: "Prav — Private Messenger",
    desc: "Active contributor — XMPP-based encrypted messaging app for iOS",
    url: "https://prav.app",
    monogram: "P",
    monogramClass: "bg-[#0e2a1d] border-[#1b5e3a] text-[#30d158]",
  },
  {
    id: "xmpp",
    name: "XMPP Standards Foundation",
    desc: "Open communication protocol — Jabber / fully encrypted chat systems",
    url: "https://xmpp.org",
    logo: "https://xmpp.org/images/logos/xmpp-logo.svg",
    fallbackLogo: "/images/xmpp-logo.svg",
  },
];

export const mergedPRs: MergedPR[] = [
  { repo: "prav/prav-ios", title: "adding prav server and boarding" },
  { repo: "prav/prav-ios", title: "autoDownloadSettings rewrite #1033" },
  { repo: "monal-im/Monal", title: "Monal Onboarding #1083" },
  { repo: "monal-im/Monal", title: "Rewrite privacy settings UI #993 #1021" },
  { repo: "monal-im/Monal", title: "adding icons in privacy settings #1037" },
];

export const blogPosts: BlogPost[] = [
  {
    title:
      "Google Summer Of Code (GSoC) — My experience #2 — midterm evaluations @ XMPP standards foundation",
    date: "Jul 31, 2024",
    url: "https://thevaidik.medium.com/google-summer-of-code-gsoc-my-experience-2-midterm-evaluations-xmpp-standards-foundation-3be8b27dc653",
    claps: 52,
  },
  {
    title:
      "Google Summer Of Code (GSoC) — My experience #1 @ XMPP standards foundation",
    date: "Jun 25, 2024",
    url: "https://thevaidik.medium.com/google-summer-of-code-gsoc-my-experience-1-xmpp-standards-foundation-da781ac95560",
    claps: 52,
  },
];

export const interests = [
  "iOS Development",
  "macOS Development",
  "Rust Programming",
  "Consciousness & Bicameral Mind",
  "Space Exploration",
];

export const socialLinks: SocialLink[] = [
  { id: "github", name: "GitHub", url: "https://github.com/thevaidik", handle: "@thevaidik" },
  { id: "twitter", name: "Twitter", url: "https://twitter.com/thevaidik_", handle: "@thevaidik_" },
  { id: "youtube", name: "YouTube", url: "https://www.youtube.com/@thevaidik_", handle: "@thevaidik_" },
  { id: "linkedin", name: "LinkedIn", url: "https://linkedin.com/in/vaidikxx", handle: "in/vaidikxx" },
  { id: "medium", name: "Medium", url: "https://medium.com/@thevaidik", handle: "@thevaidik" },
  { id: "email", name: "Email", url: "mailto:vaidik50000@gmail.com", handle: "vaidik50000@gmail.com" },
];

export const serverSpecs = [
  { label: "Host", value: "UmbrelOS (x86_64)", accent: "default" as const },
  { label: "Orchestration", value: "Portainer · Nested Docker", accent: "default" as const },
  { label: "Web Server", value: "nginx:alpine (Static SPA)", accent: "default" as const },
  { label: "Ingress", value: "Cloudflare Tunnel (QUIC)", accent: "blue" as const },
  { label: "DNS / Routing", value: "CNAME Apex Flattening", accent: "default" as const },
  { label: "Admin Access", value: "Tailscale Mesh VPN (SSH)", accent: "default" as const },
  { label: "Router Exposure", value: "Zero open router ports", accent: "green" as const },
];

export const roomMeta: { id: RoomObjectId; label: string; prop: string }[] = [
  { id: "resume", label: "Resume & Bio", prop: "Ultrawide Monitor" },
  { id: "apps", label: "Apps", prop: "iPhone & iPad" },
  { id: "tools", label: "Dev Tools", prop: "Tool Desk" },
  { id: "bookshelf", label: "Blogs & Vlogs", prop: "Bookshelf" },
  { id: "server", label: "Home Server", prop: "Gallery Frame" },
  { id: "opensource", label: "Open Source", prop: "Pinboard" },
  { id: "contributions", label: "Merged PRs", prop: "Credenza" },
  { id: "interests", label: "Interests", prop: "Telescope" },
  { id: "tweets", label: "Tweets", prop: "Desk Note" },
  { id: "contact", label: "Contact", prop: "Envelope Tray" },
];
