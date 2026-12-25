import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Braces,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  GitCompare,
  Github,
  Linkedin,
  Mail,
  Send,
  Server,
  Star,
  Twitter,
  Youtube,
} from "lucide-react";
import {
  apps,
  blogPosts,
  developerTools,
  interests,
  mergedPRs,
  openSourceInitiatives,
  profile,
  serverSpecs,
  socialLinks,
  webPlatforms,
  type RoomObjectId,
} from "@/data/portfolioData";

const toolIcon = (id: "diff" | "json" | "api") => {
  if (id === "diff") return <GitCompare size={18} className="text-[#2997ff]" />;
  if (id === "json") return <Braces size={18} className="text-[#30d158]" />;
  return <Send size={18} className="text-[#ff9f0a]" />;
};

const socialIcon = (id: string) => {
  switch (id) {
    case "github":
      return <Github size={15} />;
    case "twitter":
      return <Twitter size={15} />;
    case "youtube":
      return <Youtube size={15} />;
    case "linkedin":
      return <Linkedin size={15} />;
    case "medium":
      return <BookOpen size={15} />;
    default:
      return <Mail size={15} />;
  }
};

const ResumePanel = () => {
  const [copiedCode, setCopiedCode] = useState(false);

  const copyCode = useCallback(() => {
    navigator.clipboard.writeText(profile.swiftSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-medium text-[#2997ff]">{profile.frameworkTag}</span>
        <h3 className="text-3xl font-bold tracking-tight text-white mt-0.5">{profile.name}</h3>
        <p className="text-[16px] text-[#ceced2] mt-2 leading-relaxed">{profile.tagline}</p>
        <div className="flex items-center gap-2 flex-wrap mt-4 text-xs text-[#a1a1a6]">
          {profile.platforms.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-2">
              {i > 0 && <span className="text-[#48484a]">|</span>}
              <span>{p}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-3 text-[15px] text-[#ceced2] leading-relaxed border-t border-[#242426] pt-5">
        <p>
          I am an iOS &amp; macOS developer, open for interesting projects. My open source work has been primarily in the{" "}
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

      <div>
        <div className="flex items-center justify-between text-xs text-[#86868b] mb-2">
          <span className="font-mono">Swift</span>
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

      <div className="flex items-center gap-2.5 flex-wrap text-xs pt-1">
        {profile.emails.map((email) => (
          <a
            key={email}
            href={`mailto:${email}`}
            className="email-silver-shine flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px]"
          >
            <Mail className="w-3.5 h-3.5 text-[#f1f5f9]" /> {email}
          </a>
        ))}
      </div>
    </div>
  );
};

const AppsPanel = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <p className="text-xs text-[#86868b]">Shipped on the Apple App Store &amp; web.</p>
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
    <div className="divide-y divide-[#242426] border-y border-[#242426]">
      {apps.map((app) => (
        <div key={app.name} className="flex items-start gap-3.5 py-4">
          <img
            src={app.icon}
            alt={`${app.name} icon`}
            width={44}
            height={44}
            loading="lazy"
            decoding="async"
            className="w-11 h-11 rounded-[10px] border border-[#2c2c2e] flex-shrink-0 mt-0.5"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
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
                    className={
                      i < Math.floor(app.rating)
                        ? "text-[#ffd60a] fill-[#ffd60a]"
                        : "text-[#48484a]"
                    }
                  />
                ))}
                <span className="ml-1 font-medium">
                  {app.rating} ({app.ratingCount})
                </span>
              </div>
              <span>·</span>
              <span>{app.category}</span>
            </div>
          </div>
        </div>
      ))}
      {webPlatforms.map((web) => (
        <div key={web.name} className="flex items-start gap-3.5 py-4">
          <div className="w-11 h-11 rounded-[10px] bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center flex-shrink-0 mt-0.5">
            <img
              src={web.icon}
              alt={web.name}
              width={22}
              height={22}
              loading="lazy"
              decoding="async"
              className="w-5 h-5"
            />
          </div>
          <div className="flex-1 min-w-0">
            <a
              href={web.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
            >
              <span>{web.name}</span>
              <ExternalLink size={12} className="text-[#86868b]" />
            </a>
            <p className="text-xs font-medium text-[#86868b] mt-0.5">{web.subtitle}</p>
            <p className="text-[13px] text-[#ceced2] mt-1 leading-relaxed">{web.desc}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const ToolsPanel = () => (
  <div className="space-y-2">
    <p className="text-xs text-[#86868b] mb-3">
      Browser-based utilities hosted alongside this portfolio — lazy-loaded so the main room stays instant.
    </p>
    <div className="divide-y divide-[#242426] border-y border-[#242426]">
      {developerTools.map((tool) => (
        <Link
          key={tool.id}
          to={tool.path}
          className="flex items-start gap-3.5 py-4 hover:bg-[#1c1c1e]/60 px-2 -mx-2 rounded-lg transition-colors"
        >
          <div className="w-10 h-10 rounded-[10px] bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center flex-shrink-0 mt-0.5">
            {toolIcon(tool.id)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-[#2997ff] inline-flex items-center gap-1">
                <span>{tool.name}</span>
                <ChevronRight size={13} className="text-[#86868b]" />
              </span>
              <span className="text-xs font-mono text-[#86868b] px-2 py-0.5 rounded bg-[#1c1c1e] border border-[#2c2c2e]">
                {tool.badge}
              </span>
            </div>
            <p className="text-xs font-medium text-[#86868b] mt-0.5">{tool.subtitle}</p>
            <p className="text-[13px] text-[#ceced2] mt-1 leading-relaxed">{tool.desc}</p>
          </div>
        </Link>
      ))}
    </div>
  </div>
);

const BookshelfPanel = () => (
  <div className="space-y-5">
    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#86868b]">
          YouTube Vlogs &amp; Videos
        </h4>
        <a
          href="https://www.youtube.com/@thevaidik_"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#2997ff] hover:underline"
        >
          @thevaidik_ →
        </a>
      </div>
      <a
        href="https://www.youtube.com/@thevaidik_"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[#1c1c1e] border border-[#2c2c2e] hover:border-[#ff453a]/60 transition-colors"
      >
        <div className="w-10 h-10 rounded-lg bg-[#2c1215] border border-[#5c1e24] flex items-center justify-center flex-shrink-0">
          <Youtube size={20} className="text-[#ff453a]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-white">Vaidik on YouTube</div>
          <p className="text-xs text-[#a1a1a6]">Vlogs, builds, and development updates.</p>
        </div>
        <ExternalLink size={14} className="text-[#86868b]" />
      </a>
    </div>

    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#86868b]">
          Written Volumes (Medium Blog Posts)
        </h4>
        <a
          href="https://medium.com/@thevaidik"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#2997ff] hover:underline"
        >
          Read more on Medium →
        </a>
      </div>
      <div className="divide-y divide-[#242426] border-y border-[#242426]">
        {blogPosts.map((post) => (
          <div key={post.url} className="py-3.5">
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[14px] font-semibold text-[#2997ff] hover:underline inline-flex items-start gap-1.5 leading-snug"
            >
              <span>{post.title}</span>
              <ExternalLink size={12} className="text-[#86868b] flex-shrink-0 mt-1" />
            </a>
            <div className="flex items-center gap-2 mt-1 text-xs text-[#86868b]">
              <span>{post.date}</span>
              <span>·</span>
              <span>👏 {post.claps} claps</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const ServerFramePanel = () => (
  <div className="space-y-4">
    <div className="flex items-center gap-3 p-3.5 rounded-lg bg-[#0d1f14] border border-[#1d5e34]">
      <div className="w-9 h-9 rounded-lg bg-[#122e1b] border border-[#1d6f34] flex items-center justify-center flex-shrink-0">
        <Server size={18} className="text-[#30d158]" />
      </div>
      <div>
        <div className="text-sm font-semibold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#30d158]" />
          Live on Home Server
        </div>
        <p className="text-xs text-[#a1d9b4]">
          No Vercel or managed cloud hosting — this site serves straight from my desk via UmbrelOS and Cloudflare Tunnel.
        </p>
      </div>
    </div>

    <div className="rounded-lg border border-[#242426] bg-[#161617] divide-y divide-[#242426] font-mono text-xs">
      {serverSpecs.map((spec) => (
        <div key={spec.label} className="flex items-center justify-between gap-4 px-3.5 py-2.5">
          <span className="text-[#86868b]">{spec.label}</span>
          <span
            className={
              spec.accent === "blue"
                ? "text-[#2997ff]"
                : spec.accent === "green"
                ? "text-[#30d158]"
                : "text-[#f5f5f7]"
            }
          >
            {spec.value}
          </span>
        </div>
      ))}
    </div>

    <p className="text-xs text-[#86868b] leading-relaxed">
      Traffic path: <span className="font-mono text-[#ceced2]">Visitor → Cloudflare Edge → QUIC Tunnel → cloudflared → Portainer Docker (nginx:alpine)</span>.
    </p>
  </div>
);

const OpenSourcePanel = () => (
  <div className="divide-y divide-[#242426] border-y border-[#242426]">
    {openSourceInitiatives.map((item) => (
      <div key={item.id} className="flex items-start gap-3.5 py-4">
        {item.logo ? (
          <div className="w-10 h-10 rounded-lg bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center p-1.5 flex-shrink-0 mt-0.5">
            <img
              src={item.logo}
              onError={
                item.fallbackLogo
                  ? (e) => {
                      (e.target as HTMLImageElement).src = item.fallbackLogo!;
                    }
                  : undefined
              }
              alt={item.name}
              width={36}
              height={36}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5 ${item.monogramClass}`}
          >
            {item.monogram}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[15px] font-semibold text-[#2997ff] hover:underline inline-flex items-center gap-1"
          >
            <span>{item.name}</span>
            <ExternalLink size={12} className="text-[#86868b]" />
          </a>
          <p className="text-[13px] text-[#ceced2] mt-0.5">{item.desc}</p>
        </div>
      </div>
    ))}
  </div>
);

const ContributionsPanel = () => (
  <div className="space-y-3">
    <p className="text-xs text-[#86868b]">Revision history across open source repositories</p>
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
          {mergedPRs.map((item) => (
            <tr key={`${item.repo}-${item.title}`} className="hover:bg-[#1c1c1e]/60 transition-colors">
              <td className="py-2.5 px-3.5 font-mono text-[#86868b] whitespace-nowrap">{item.repo}</td>
              <td className="py-2.5 px-3.5 text-[#f5f5f7]">{item.title}</td>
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
);

const InterestsPanel = () => (
  <div className="space-y-4">
    <p className="text-xs text-[#86868b]">Things I keep coming back to outside the editor.</p>
    <div className="flex flex-wrap gap-2">
      {interests.map((item) => (
        <span
          key={item}
          className="px-3 py-1.5 rounded-full bg-[#1c1c1e] border border-[#2c2c2e] text-[13px] text-[#f5f5f7]"
        >
          {item}
        </span>
      ))}
    </div>
  </div>
);

const TweetsPanel = () => {
  const [loaded, setLoaded] = useState(false);

  const loadTimeline = useCallback(() => {
    setLoaded(true);
    if (!document.getElementById("twitter-wjs")) {
      const script = document.createElement("script");
      script.id = "twitter-wjs";
      script.src = "https://platform.twitter.com/widgets.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  if (loaded) {
    return (
      <div className="border border-[#242426] rounded-lg p-2 bg-[#161617] overflow-hidden">
        <a
          className="twitter-timeline"
          data-theme="dark"
          data-height="360"
          data-chrome="noheader nofooter noborders transparent"
          href="https://twitter.com/thevaidik_"
        >
          Loading tweets...
        </a>
      </div>
    );
  }

  return (
    <div className="border border-[#242426] rounded-lg p-5 bg-[#161617] space-y-4">
      <div className="space-y-1">
        <div className="text-sm font-semibold text-white flex items-center gap-2">
          <Twitter size={16} className="text-[#2997ff]" />
          <span>Vaidik</span>
          <span className="text-xs font-normal text-[#86868b]">@thevaidik_</span>
        </div>
        <p className="text-xs text-[#a1a1a6]">
          Updates on iOS &amp; macOS development, Swift, open source protocols, and products.
        </p>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={loadTimeline}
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
  );
};

const ContactPanel = () => (
  <div className="space-y-4">
    <p className="text-xs text-[#86868b]">Open to collaboration — reach out anytime.</p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {socialLinks.map((link) => {
        const isEmail = link.id === "email";
        return (
          <a
            key={link.id}
            href={link.url}
            target={isEmail ? undefined : "_blank"}
            rel={isEmail ? undefined : "noopener noreferrer"}
            className={
              isEmail
                ? "email-silver-shine flex items-center gap-3 p-3 rounded-lg"
                : "flex items-center gap-3 p-3 rounded-lg border border-[#242426] bg-[#161617] hover:border-[#2997ff]/50 hover:bg-[#1c1c1e] transition-colors"
            }
          >
            <span className={isEmail ? "text-[#f1f5f9]" : "text-[#86868b]"}>
              {socialIcon(link.id)}
            </span>
            <div className="min-w-0">
              <div className={`text-xs font-semibold ${isEmail ? "text-[#f8fafc]" : "text-[#2997ff]"}`}>
                {link.name}
              </div>
              <div className={`text-[11px] truncate ${isEmail ? "text-[#e2e8f0]" : "text-[#86868b]"}`}>
                {link.handle}
              </div>
            </div>
          </a>
        );
      })}
    </div>
  </div>
);

export const renderObjectPanel = (id: RoomObjectId) => {
  switch (id) {
    case "resume":
      return <ResumePanel />;
    case "apps":
      return <AppsPanel />;
    case "tools":
      return <ToolsPanel />;
    case "bookshelf":
      return <BookshelfPanel />;
    case "server":
      return <ServerFramePanel />;
    case "opensource":
      return <OpenSourcePanel />;
    case "contributions":
      return <ContributionsPanel />;
    case "interests":
      return <InterestsPanel />;
    case "tweets":
      return <TweetsPanel />;
    case "contact":
      return <ContactPanel />;
  }
};
