import { useState } from "react";
import { Server, ChevronDown, ChevronUp } from "lucide-react";

/**
 * Corner infrastructure disclaimer showcasing the self-hosted Umbrel + Portainer + Cloudflare Tunnel stack.
 */
const SelfHostedBadge = () => {
  const [expanded, setExpanded] = useState(true);

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-full bg-[#161617] border border-[#2c2c2e] hover:border-[#2997ff]/60 text-xs text-[#f5f5f7] shadow-xl transition-colors"
        aria-label="Show self-hosted server details"
      >
        <span className="w-2 h-2 rounded-full bg-[#30d158]" />
        <Server size={13} className="text-[#2997ff]" />
        <span className="font-medium">Self-Hosted on Umbrel</span>
        <ChevronUp size={13} className="text-[#86868b]" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Self-hosted server disclaimer"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[320px] rounded-xl bg-[#161617] border border-[#2c2c2e] shadow-2xl overflow-hidden text-xs"
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#1c1c1e] border-b border-[#2c2c2e]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#30d158] flex-shrink-0" />
          <span className="font-semibold text-white tracking-tight">
            Self-Hosted Infrastructure
          </span>
        </div>
        <button
          onClick={() => setExpanded(false)}
          className="p-1 rounded hover:bg-[#2c2c2e] text-[#86868b] hover:text-white transition-colors"
          title="Minimize"
          aria-label="Minimize self-hosted disclaimer"
        >
          <ChevronDown size={14} />
        </button>
      </div>

      <div className="p-3.5 space-y-2.5">
        <p className="text-[12px] text-[#ceced2] leading-relaxed">
          Running live on my own home server — no managed cloud hosting. Built as a real-world systems &amp; DevOps showcase.
        </p>

        <div className="space-y-1.5 pt-1 border-t border-[#242426] font-mono text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#86868b]">Host</span>
            <span className="text-[#f5f5f7]">UmbrelOS (x86_64)</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#86868b]">Container</span>
            <span className="text-[#f5f5f7]">Portainer · Docker · Nginx</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#86868b]">Ingress</span>
            <span className="text-[#2997ff]">Cloudflare Tunnel (QUIC)</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#86868b]">DNS / Mesh</span>
            <span className="text-[#f5f5f7]">CNAME Apex · Tailscale</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#86868b]">Exposure</span>
            <span className="text-[#30d158]">Zero open router ports</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default SelfHostedBadge;
