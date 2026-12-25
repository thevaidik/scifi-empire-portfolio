import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, Compass, Lamp, MessageCircle, Palette, Send, X } from "lucide-react";
import { developerTools, roomMeta, type RoomObjectId } from "@/data/portfolioData";
import { SceneBackdrops } from "./SceneBackdrops";
import RoomDroids, { type RoomDroidsHandle, type WorldPropRefs } from "./RoomDroids";
import type { BrainSnapshot } from "./walleBrain";
import { checkWalleHealth } from "./walleWorldClient";
import { themeOrder, themes, type PenthouseTheme } from "./themes";

interface RoomSceneProps {
  theme: PenthouseTheme;
  activeObject: RoomObjectId | null;
  onChangeTheme: (theme: PenthouseTheme) => void;
  onSelect: (id: RoomObjectId) => void;
  onSwitchToList: () => void;
}

const RoomScene = ({ theme, activeObject, onChangeTheme, onSelect, onSwitchToList }: RoomSceneProps) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<{ prop: string; label: string; color?: string } | null>(null);
  const [moodAlt, setMoodAlt] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [brainOpen, setBrainOpen] = useState(false);
  const [brainSnap, setBrainSnap] = useState<BrainSnapshot | null>(null);
  const [serverStatus, setServerStatus] = useState<"connecting" | "online" | "offline">("connecting");
  const [serverModel, setServerModel] = useState("qwen2.5-0.5b-q4");
  const [chatText, setChatText] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [chatLog, setChatLog] = useState<{ who: "You" | "WALL-E"; text: string }[]>([]);
  const [walleHovered, setWalleHovered] = useState(false);
  const [inlineChatOpen, setInlineChatOpen] = useState(false);
  const [inlineChatText, setInlineChatText] = useState("");

  const droidsRef = useRef<RoomDroidsHandle>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const chatAnchorRef = useRef<HTMLDivElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const hoverHideTimerRef = useRef<number | null>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  const handleWalleHover = (hovering: boolean) => {
    if (hoverHideTimerRef.current) {
      window.clearTimeout(hoverHideTimerRef.current);
      hoverHideTimerRef.current = null;
    }
    if (hovering) {
      setWalleHovered(true);
    } else {
      hoverHideTimerRef.current = window.setTimeout(() => setWalleHovered(false), 450);
    }
  };

  useEffect(() => {
    if (inlineChatOpen) {
      window.setTimeout(() => inlineInputRef.current?.focus(), 30);
    }
  }, [inlineChatOpen]);

  useEffect(() => {
    return () => {
      if (hoverHideTimerRef.current) window.clearTimeout(hoverHideTimerRef.current);
    };
  }, []);

  // Direct-DOM refs for every interactable prop in the penthouse
  const plantRef = useRef<SVGGElement>(null);
  const bookshelfRef = useRef<SVGGElement>(null);
  const tooldeskRef = useRef<SVGGElement>(null);
  const lampRef = useRef<SVGGElement>(null);
  const monitorRef = useRef<SVGGElement>(null);
  const tabletRef = useRef<SVGGElement>(null);
  const tweetsRef = useRef<SVGGElement>(null);
  const contactRef = useRef<SVGGElement>(null);
  const telescopeRef = useRef<SVGGElement>(null);
  const credenzaRef = useRef<SVGGElement>(null);
  const chairRef = useRef<SVGGElement>(null);

  const worldRefs = useMemo<WorldPropRefs>(
    () => ({
      plant: plantRef,
      bookshelf: bookshelfRef,
      tooldesk: tooldeskRef,
      lamp: lampRef,
      monitor: monitorRef,
      tablet: tabletRef,
      tweets: tweetsRef,
      contact: contactRef,
      telescope: telescopeRef,
      credenza: credenzaRef,
      chair: chairRef,
    }),
    []
  );

  // Check server LLM health when mounted or opening Brain drawer
  useEffect(() => {
    let alive = true;
    const probe = async () => {
      const h = await checkWalleHealth();
      if (!alive) return;
      if (h.ok) {
        setServerStatus("online");
        if (h.model) setServerModel(h.model);
      } else {
        setServerStatus("offline");
      }
    };
    probe();
    return () => {
      alive = false;
    };
  }, [brainOpen]);

  // Poll brain snapshot ONLY while the Brain drawer is open (zero background overhead)
  useEffect(() => {
    if (!brainOpen) return;
    const sync = () => {
      if (droidsRef.current) setBrainSnap(droidsRef.current.getSnapshot());
    };
    sync();
    const id = window.setInterval(sync, 800);
    return () => window.clearInterval(id);
  }, [brainOpen]);

  const sendInlineChat = async (e: FormEvent) => {
    e.preventDefault();
    const text = inlineChatText.trim();
    if (!text || !droidsRef.current || chatBusy) return;
    setChatBusy(true);
    setInlineChatText("");
    setChatLog((prev) => [...prev.slice(-3), { who: "You", text }]);
    const cmd = await droidsRef.current.triggerServerAct("chat", text);
    if (cmd?.say) {
      setChatLog((prev) => [...prev.slice(-3), { who: "WALL-E", text: cmd.say! }]);
    }
    setChatBusy(false);
    setBrainSnap(droidsRef.current.getSnapshot());
  };

  const sendChatToWalle = async (e: FormEvent) => {
    e.preventDefault();
    const text = chatText.trim();
    if (!text || !droidsRef.current || chatBusy) return;
    setChatBusy(true);
    setChatText("");
    setChatLog((prev) => [...prev.slice(-3), { who: "You", text }]);
    const cmd = await droidsRef.current.triggerServerAct("chat", text);
    if (cmd?.say) {
      setChatLog((prev) => [...prev.slice(-3), { who: "WALL-E", text: cmd.say! }]);
    }
    setChatBusy(false);
    setBrainSnap(droidsRef.current.getSnapshot());
  };

  // Subtle 3-plane GPU parallax refs (zero React re-renders per mouse move)
  const backPlaneRef = useRef<SVGGElement>(null);
  const midPlaneRef = useRef<SVGGElement>(null);
  const floorPlaneRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let running = false;

    const applyParallax = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;

      if (backPlaneRef.current) {
        backPlaneRef.current.setAttribute(
          "transform",
          `translate(${(-curX * 14).toFixed(2)}, ${(-curY * 6).toFixed(2)})`
        );
      }
      if (midPlaneRef.current) {
        midPlaneRef.current.setAttribute(
          "transform",
          `translate(${(-curX * 4).toFixed(2)}, ${(-curY * 2).toFixed(2)})`
        );
      }
      if (floorPlaneRef.current) {
        floorPlaneRef.current.setAttribute(
          "transform",
          `translate(${(curX * 2.5).toFixed(2)}, ${(curY * 1.2).toFixed(2)})`
        );
      }

      if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
        rafId = requestAnimationFrame(applyParallax);
      } else {
        running = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(applyParallax);
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(applyParallax);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, []);

  const cfg = themes[theme];

  // Theme-adaptive Tron: Uprising 3D cel-shading palette
  const isDeco = theme === "artdeco";
  const isTron = theme === "tron";
  const trim = isDeco ? "#d8b36a" : moodAlt ? "#ff6a00" : "#00f0ff";
  const trimBright = isDeco ? "#f7e2ab" : moodAlt ? "#ffb273" : "#8bf8ff";
  const trimDark = isDeco ? "#6e5426" : moodAlt ? "#733106" : "#0a5766";
  const trimSec = isDeco ? "#5cc4ab" : moodAlt ? "#00f0ff" : "#ff6a00";
  const accentPrimary = moodAlt && isDeco ? "#5cc4ab" : trimBright;
  const textLight = isDeco ? "#f5ebd6" : "#e0fbff";
  const textMuted = isDeco ? "#cbb78f" : "#6ed6e6";
  const deskFill = isDeco ? "url(#walnutLacquered)" : "#041220";
  const deskSide = isDeco ? "#140d09" : "#01070e";
  const panelFill = isDeco ? "rgba(11,15,20,0.96)" : "rgba(2,10,18,0.96)";
  const screenFill = isDeco ? "url(#decoScreen)" : "#01070e";
  const cabinetFill = isDeco ? "#161c24" : "#030c17";
  const cabinetSide = isDeco ? "#090c11" : "#010409";
  const cabinetTop = isDeco ? "#262f3b" : "#072030";
  const shelfFill = isDeco ? "#1a1412" : "#030b14";
  const shelfSide = isDeco ? "#0c0808" : "#010408";
  const kwColor = isDeco ? "#e07e63" : "#ff6a00";
  const strColor = isDeco ? "#5cc4ab" : "#00f0ff";

  const hotspotProps = (id: RoomObjectId, prop: string, label: string, color?: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `${prop} — ${label}`,
    className: "room-hotspot cursor-pointer outline-none",
    onClick: () => onSelect(id),
    onMouseEnter: () => setHovered({ prop, label, color }),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setHovered({ prop, label, color }),
    onBlur: () => setHovered(null),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(id);
      }
    },
  });

  const toolPadProps = (
    path: string,
    label: string,
    desc: string,
    className: string,
    color: string
  ) => ({
    role: "link" as const,
    tabIndex: 0,
    "aria-label": `Open ${label}`,
    className: `${className} cursor-pointer outline-none transition-all`,
    onClick: (e: React.MouseEvent<SVGGElement>) => {
      e.stopPropagation();
      navigate(path);
    },
    onMouseEnter: () => setHovered({ prop: "Tool Desk", label: `${label} — ${desc}`, color }),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setHovered({ prop: "Tool Desk", label: `${label} — ${desc}`, color }),
    onBlur: () => setHovered(null),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        navigate(path);
      }
    },
  });

  const haloColor =
    isDeco
      ? moodAlt
        ? "rgba(72,168,148,0.22)"
        : "rgba(242,214,146,0.20)"
      : moodAlt
      ? "rgba(255,106,0,0.22)"
      : "rgba(0,240,255,0.22)";

  return (
    <div
      className={`fixed inset-0 w-screen h-[100dvh] overflow-hidden select-none room-stage-perspective ${
        isTron ? "room-theme-tron" : ""
      }`}
      style={{ backgroundColor: cfg.bgBase }}
    >
      {/* === FULL-BLEED PANORAMIC 2.5D/3D PENTHOUSE === */}
      <div className="w-full h-full overflow-x-auto overflow-y-hidden sm:overflow-hidden">
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-auto min-w-[160vh] sm:min-w-0 sm:w-full block"
          role="img"
          aria-label={`Full-screen ${cfg.label} 3D graphic-novel interactive penthouse portfolio`}
        >
          <defs>
            {/* Art Deco gradients */}
            <linearGradient id="decoSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070b14" />
              <stop offset="36%" stopColor="#101a2a" />
              <stop offset="68%" stopColor="#262c36" />
              <stop offset="88%" stopColor="#5c4529" />
              <stop offset="100%" stopColor="#946f3b" />
            </linearGradient>
            <radialGradient id="decoHorizon" cx="58%" cy="90%" r="58%">
              <stop offset="0%" stopColor="rgba(242,214,146,0.34)" />
              <stop offset="48%" stopColor="rgba(168,125,62,0.14)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
            <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8c6a32" />
              <stop offset="45%" stopColor="#f7e2ab" />
              <stop offset="100%" stopColor="#7a5b28" />
            </linearGradient>
            <linearGradient id="beamGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="rgba(242,214,146,0.20)" />
              <stop offset="100%" stopColor="rgba(242,214,146,0)" />
            </linearGradient>
            <linearGradient id="decoFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141a1f" />
              <stop offset="52%" stopColor="#0d1116" />
              <stop offset="100%" stopColor="#07090d" />
            </linearGradient>
            <linearGradient id="decoFloorGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={haloColor} />
              <stop offset="55%" stopColor="rgba(216,179,106,0.04)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>
            <linearGradient id="walnutLacquered" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#462e21" />
              <stop offset="100%" stopColor="#21150f" />
            </linearGradient>
            <linearGradient id="decoScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#112229" />
              <stop offset="100%" stopColor="#081014" />
            </linearGradient>

            {/* Tron horizon glow */}
            <radialGradient id="tronHorizon" cx="50%" cy="96%" r="60%">
              <stop offset="0%" stopColor={moodAlt ? "rgba(255,106,0,0.32)" : "rgba(0,240,255,0.32)"} />
              <stop offset="50%" stopColor="rgba(0,110,140,0.10)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>

            <radialGradient id="activeHalo" cx="50%" cy="22%" r="78%">
              <stop offset="0%" stopColor={haloColor} />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
          </defs>

          {/* === PLANE 1: 3D SKYLINE, HORIZON & RUG (subtle far parallax) === */}
          <g ref={backPlaneRef}>
            <SceneBackdrops theme={theme} moodAlt={moodAlt} />
          </g>

          {/* === PLANE 2: EXTRUDED 3D FURNITURE, CONSOLE & DISPLAYS (mid parallax) === */}
          <g ref={midPlaneRef}>
            {/* Indoor Plant (Art Deco only — keeps Tron pure Grid CGI) */}
            {!isTron && (
              <g ref={plantRef} pointerEvents="none">
                <ellipse cx="132" cy="605" rx="28" ry="6.5" fill={cfg.castShadow} />
                {/* 3D faceted planter */}
                <polygon points="110,542 130,548 128,604 116,600" fill="#171d26" stroke={trim} strokeWidth="1" />
                <polygon points="130,548 150,542 144,600 128,604" fill="#0b0e14" stroke={trimDark} strokeWidth="1" />
                <polygon points="110,542 130,536 150,542 130,548" fill="#232c38" stroke={trimBright} strokeWidth="0.9" />
                <path d="M130,542 C102,504 84,480 74,454 C99,472 117,504 130,542 Z" fill="#215e50" />
                <path d="M130,542 C158,500 176,478 186,450 C161,470 142,502 130,542 Z" fill="#2c7a69" />
                <path d="M130,542 C121,490 118,462 128,428 C139,464 137,494 130,542 Z" fill="#1b473d" />
              </g>
            )}

            {/* === BOOKSHELF (3D extruded cabinet — Blogs & Vlogs) === */}
            <g ref={bookshelfRef} {...hotspotProps("bookshelf", "Bookshelf", "Blogs & Vlogs (Medium + YouTube)", trimBright)}>
              {/* Cast floor shadow */}
              <polygon points="174,626 316,626 346,642 198,642" fill={cfg.castShadow} />
              {/* Extruded dark right side wall & angled top cap */}
              {isDeco ? (
                <>
                  <polygon points="316,184 338,172 338,612 316,626" fill={shelfSide} stroke={trimDark} strokeWidth="1" />
                  <path
                    d="M174,196 Q174,158 245,158 Q316,158 316,196 L316,626 L174,626 Z"
                    fill={shelfFill}
                    stroke={trim}
                    strokeWidth="1.5"
                  />
                  {/* Rim highlight along left arch */}
                  <path d="M175,196 Q175,160 245,160" fill="none" stroke={trimBright} strokeWidth="1.2" opacity="0.7" />
                </>
              ) : (
                <>
                  <polygon points="174,168 196,156 338,156 316,168" fill={cabinetTop} stroke={trim} strokeWidth="1.1" />
                  <polygon points="316,168 338,156 338,612 316,626" fill={shelfSide} stroke={trimDark} strokeWidth="1" />
                  <rect x="174" y="168" width="142" height="458" rx="3" fill={shelfFill} stroke={trim} strokeWidth="1.5" />
                  <line x1="316" y1="168" x2="316" y2="626" stroke={trimBright} strokeWidth="1.5" opacity="0.82" />
                </>
              )}

              {/* Recessed shelf interiors + 3D ledges */}
              {[276, 366, 456, 546].map((sy) => (
                <g key={sy}>
                  <polygon points={`182,${sy} 308,${sy} 302,${sy - 6} 188,${sy - 6}`} fill={cabinetTop} opacity="0.55" />
                  <rect x="182" y={sy} width="126" height="6" fill={isTron ? "#06212c" : "#261c16"} />
                  <line x1="182" y1={sy} x2="308" y2={sy} stroke={trim} strokeWidth="0.7" opacity="0.55" />
                </g>
              ))}

              {/* Shelf 1 books (with 3D angled side edge) */}
              <rect x="190" y="214" width="16" height="62" rx="1.5" fill={isTron ? "#042c38" : "#2a6357"} stroke={isTron ? trim : "#183b34"} strokeWidth="1" />
              <rect x="202" y="214" width="4" height="62" fill={cfg.shadowSplit} />
              <rect x="209" y="222" width="14" height="54" rx="1.5" fill={isTron ? "#081c2c" : "#6b2330"} stroke={isTron ? trimSec : "#3d121a"} strokeWidth="1" />
              <rect x="226" y="210" width="17" height="66" rx="1.5" fill={isTron ? "#042c38" : "#1e364f"} stroke={isTron ? trim : "#101f2e"} strokeWidth="1" />
              <rect x="238" y="210" width="5" height="66" fill={cfg.shadowSplit} />
              <rect x="246" y="224" width="14" height="52" rx="1.5" fill={isTron ? "#082936" : "#b88d42"} />
              <g transform="rotate(-12 276 276)">
                <rect x="270" y="218" width="18" height="58" rx="1.5" fill={isTron ? "#03121d" : "#2b211b"} stroke={trim} strokeWidth="1" />
                <text x="279" y="252" textAnchor="middle" fill={trimBright} fontSize="7" fontFamily="monospace" transform="rotate(-90 279 252)">
                  GSoC
                </text>
              </g>

              {/* Vlog tapes & 3D faceted camera */}
              <rect x="190" y="334" width="58" height="12" rx="2" fill={isTron ? "#061d2b" : "#4f1c26"} />
              <rect x="194" y="348" width="60" height="12" rx="2" fill={isTron ? "#061d2b" : "#1c3530"} />
              <polygon points="262,328 268,322 308,322 302,328" fill={cabinetTop} stroke={trimDark} strokeWidth="0.7" />
              <rect x="262" y="328" width="40" height="30" rx="3" fill={isTron ? "#04101a" : "#1b1a18"} stroke={trim} strokeWidth="1" />
              <circle cx="282" cy="343" r="8.5" fill="#060a10" stroke={trimBright} strokeWidth="1.3" />
              <circle cx="282" cy="343" r="3" fill={trimSec} />

              {/* Lower shelves */}
              <rect x="190" y="392" width="18" height="64" rx="1.5" fill={isTron ? "#042c38" : "#6b2330"} />
              <rect x="203" y="392" width="5" height="64" fill={cfg.shadowSplit} />
              <rect x="211" y="402" width="16" height="54" rx="1.5" fill={isTron ? "#071f2e" : "#b88d42"} />
              <rect x="230" y="388" width="18" height="68" rx="1.5" fill={isTron ? "#042c38" : "#1f4d43"} />
              <rect x="251" y="404" width="14" height="52" rx="1.5" fill={isTron ? "#071f2e" : "#263345"} />

              <rect x="192" y="492" width="44" height="54" rx="2" fill={isTron ? "#04101a" : "#181f28"} />
              <circle cx="214" cy="519" r="14" fill="#06090e" stroke={trim} strokeWidth="1.2" />
              <rect x="244" y="502" width="15" height="44" rx="1.5" fill={isTron ? "#032630" : "#3b261c"} />
              <rect x="262" y="496" width="15" height="50" rx="1.5" fill={isTron ? "#032630" : "#591f2a"} />
            </g>

            {/* === OPEN SOURCE DISPLAY (Extruded 3D floating slab — crisp shared corner) === */}
            <g {...hotspotProps("opensource", "Display Board", "Open Source — GSoC · XMPP · Monal · Prav", trimSec)}>
              <polygon points="384,166 582,166 582,290 384,290" fill={cfg.castShadow} />
              <polygon points="570,158 582,150 582,276 570,284" fill={cabinetSide} stroke={trimDark} strokeWidth="0.9" />
              <polygon points="372,158 384,150 582,150 570,158" fill={cabinetTop} stroke={trim} strokeWidth="0.9" />
              <rect x="372" y="158" width="198" height="126" rx={isDeco ? 4 : 3} fill={panelFill} stroke={trim} strokeWidth="1.4" />
              {/* Diagonal cel glass sheen */}
              <polygon points="372,158 470,158 422,284 372,284" fill={trimBright} opacity="0.045" pointerEvents="none" />
              <line x1="372" y1="158" x2="570" y2="158" stroke={trimBright} strokeWidth="1.3" opacity="0.72" />

              <rect x="392" y="178" width="74" height="42" rx="3" fill={isTron ? "#041621" : "#1b1812"} stroke={trimDark} strokeWidth="0.9" />
              <text x="429" y="196" textAnchor="middle" fill={trimBright} fontSize="9.5" fontWeight="700" fontFamily={isDeco ? "Georgia, serif" : "monospace"}>
                GSoC &apos;24
              </text>
              <text x="429" y="209" textAnchor="middle" fill={textMuted} fontSize="7.2" fontFamily="monospace">Monal iOS</text>

              <rect x="476" y="178" width="74" height="42" rx="3" fill={isTron ? "#041621" : "#102120"} stroke={trimDark} strokeWidth="0.9" />
              <text x="513" y="196" textAnchor="middle" fill={trimSec} fontSize="9.5" fontWeight="700" fontFamily={isDeco ? "Georgia, serif" : "monospace"}>
                XMPP
              </text>
              <text x="513" y="209" textAnchor="middle" fill={textMuted} fontSize="7.2" fontFamily="monospace">Prav · Jabber</text>

              <text x="471" y="256" textAnchor="middle" fill={textLight} fontSize="8.8" fontFamily="monospace" letterSpacing="2">
                OPEN SOURCE
              </text>
            </g>

            {/* === GALLERY FRAME (Extruded 3D Self-Hosted Home Server Plaque — crisp shared corner) === */}
            <g {...hotspotProps("server", "Gallery Frame", "Self-Hosted Home Server Specs", trimBright)}>
              <polygon points="634,164 958,164 958,318 634,318" fill={cfg.castShadow} />
              <polygon points="944,154 956,146 956,304 944,312" fill={cabinetSide} stroke={trimDark} strokeWidth="1" />
              <polygon points="622,154 634,146 956,146 944,154" fill={cabinetTop} stroke={trim} strokeWidth="1" />
              <rect x="622" y="154" width="322" height="158" rx={isDeco ? 4 : 3} fill={panelFill} stroke={trim} strokeWidth="1.6" />
              <polygon points="622,154 770,154 704,312 622,312" fill={trimBright} opacity="0.04" pointerEvents="none" />
              <line x1="622" y1="154" x2="944" y2="154" stroke={trimBright} strokeWidth="1.4" opacity="0.78" />

              <circle cx="656" cy="190" r="4.5" fill={isTron ? "#00f0ff" : "#5cc4ab"} />
              <text x="670" y="194" fill={textLight} fontSize="12" fontWeight="700" fontFamily={isDeco ? "Georgia, serif" : "sans-serif"} letterSpacing="0.8">
                SELF-HOSTED HOME SERVER
              </text>
              <text x="652" y="228" fill={textLight} fontSize="10.2" fontFamily="monospace">
                Host: UmbrelOS (x86_64)
              </text>
              <text x="652" y="247" fill={textMuted} fontSize="10.2" fontFamily="monospace">
                Portainer · Docker · nginx:alpine
              </text>
              <text x="652" y="266" fill={trimBright} fontSize="10.2" fontFamily="monospace">
                Cloudflare Tunnel (QUIC) · Apex CNAME
              </text>
              <text x="652" y="285" fill={isTron ? "#00f0ff" : "#5cc4ab"} fontSize="10" fontFamily="monospace">
                ● Zero open router ports · Tailscale SSH
              </text>
            </g>

            {/* === DEDICATED TOOLDESK (Extruded 3D angled slab + beveled pads) === */}
            <g ref={tooldeskRef} {...hotspotProps("tools", "Tool Desk", "Diff Checker · JSON Viewer · API Tester", trimBright)}>
              {/* Floor cast shadow */}
              <polygon points="354,672 558,672 580,686 370,686" fill={cfg.castShadow} pointerEvents="none" />
              {/* Extruded tabletop top + dark right bevel + front lip */}
              <polygon points="346,544 376,498 540,498 558,544" fill={isTron ? "#051929" : "#34221a"} stroke={trim} strokeWidth="1.4" />
              <polygon points="540,498 558,544 558,559 540,516" fill={deskSide} stroke={trimDark} strokeWidth="1" />
              <rect x="346" y="544" width="212" height="15" rx="3" fill={cabinetFill} stroke={trim} strokeWidth="1.4" />
              <line x1="350" y1="546" x2="554" y2="546" stroke={trimBright} strokeWidth="1.4" opacity="0.88" />
              <text x="451" y="534" textAnchor="middle" fill={textMuted} fontSize="8" fontFamily="monospace" letterSpacing="2.4">
                TOOLDESK
              </text>

              {/* 3D extruded touch pads */}
              <g {...toolPadProps(developerTools[0].path, developerTools[0].name, developerTools[0].subtitle, "tool-pad-cyan", isTron ? "#00f0ff" : "#5cc4ab")}>
                <polygon points="418,454 424,458 424,516 418,512" fill={cabinetSide} />
                <rect x="368" y="454" width="50" height="58" rx="4" fill={isTron ? "#031c26" : "#0f2421"} stroke={isTron ? "#00f0ff" : "#5cc4ab"} strokeWidth="1.7" />
                <line x1="370" y1="455" x2="416" y2="455" stroke="#ffffff" strokeWidth="1" opacity="0.45" />
                <text x="393" y="481" textAnchor="middle" fill={isTron ? "#00f0ff" : "#82dec8"} fontSize="18" fontFamily="monospace" fontWeight="700">±</text>
                <text x="393" y="500" textAnchor="middle" fill={textLight} fontSize="7.5" fontFamily="monospace">DIFF</text>
              </g>

              <g {...toolPadProps(developerTools[1].path, developerTools[1].name, developerTools[1].subtitle, "tool-pad-green", trimBright)}>
                <polygon points="476,446 482,450 482,516 476,512" fill={cabinetSide} />
                <rect x="426" y="446" width="50" height="66" rx="4" fill={isTron ? "#031f24" : "#241d11"} stroke={trimBright} strokeWidth="1.7" />
                <line x1="428" y1="447" x2="474" y2="447" stroke="#ffffff" strokeWidth="1" opacity="0.45" />
                <text x="451" y="478" textAnchor="middle" fill={trimBright} fontSize="15" fontFamily="monospace" fontWeight="700">{"{}"}</text>
                <text x="451" y="500" textAnchor="middle" fill={textLight} fontSize="7.5" fontFamily="monospace">JSON</text>
              </g>

              <g {...toolPadProps(developerTools[2].path, developerTools[2].name, developerTools[2].subtitle, "tool-pad-amber", isTron ? "#ff6a00" : "#d9785f")}>
                <polygon points="534,454 540,458 540,516 534,512" fill={cabinetSide} />
                <rect x="484" y="454" width="50" height="58" rx="4" fill={isTron ? "#210e02" : "#2b151a"} stroke={isTron ? "#ff6a00" : "#d9785f"} strokeWidth="1.7" />
                <line x1="486" y1="455" x2="532" y2="455" stroke="#ffffff" strokeWidth="1" opacity="0.45" />
                <text x="509" y="481" textAnchor="middle" fill={isTron ? "#ff944d" : "#f09c86"} fontSize="15" fontFamily="monospace" fontWeight="700">⇄</text>
                <text x="509" y="500" textAnchor="middle" fill={textLight} fontSize="7.5" fontFamily="monospace">API</text>
              </g>
            </g>

            {/* === EXECUTIVE DESK (3D slab tabletop + shadow; legs in depth layer below) === */}
            <ellipse cx="860" cy="596" rx="320" ry="86" fill="url(#activeHalo)" pointerEvents="none" />
            <polygon points="592,724 1140,724 1168,742 612,742" fill={cfg.castShadow} opacity="0.55" pointerEvents="none" />
            <polygon points="574,542 622,484 1106,484 1154,542" fill={deskFill} stroke={trim} strokeWidth="1.3" />
            {/* Desk bevel front face + razor top rim */}
            <rect x="574" y="542" width="580" height="19" rx="3" fill={deskSide} stroke={trim} strokeWidth="1.3" />
            <line x1="578" y1="543" x2="1150" y2="543" stroke={trimBright} strokeWidth="1.6" opacity="0.88" />
            {/* Hard cel-shadow inset desk mat */}
            <polygon points="710,530 732,494 996,494 1018,530" fill="#070c12" stroke={trimDark} strokeWidth="0.9" />

            {/* === DESK LAMP (3D shade + accent toggle) === */}
            <g
              ref={lampRef}
              role="button"
              tabIndex={0}
              aria-label="Toggle desk lamp accent"
              className="cursor-pointer outline-none"
              onClick={() => setMoodAlt((v) => !v)}
              onMouseEnter={() => setHovered({ prop: "Lamp", label: "Toggle accent lighting", color: accentPrimary })}
              onMouseLeave={() => setHovered(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setMoodAlt((v) => !v);
                }
              }}
            >
              <ellipse cx="634" cy="503" rx="20" ry="5.8" fill={trimDark} />
              <ellipse cx="634" cy="500" rx="18" ry="5" fill={trim} />
              <rect x="631" y="446" width="6" height="54" rx="2" fill={trim} />
              {isDeco ? (
                <>
                  <path d="M604,448 Q634,414 664,448 Z" fill={moodAlt ? "#2f7a68" : "#d8b36a"} stroke={trimBright} strokeWidth="1.3" />
                  <path d="M634,415 Q656,426 664,448 L634,448 Z" fill={cfg.shadowSplit} />
                </>
              ) : (
                <>
                  <polygon points="612,442 656,426 662,446 618,455" fill={trim} stroke={trimBright} strokeWidth="1.2" />
                  <polygon points="638,432 656,426 662,446 640,450" fill={cfg.shadowSplit} />
                </>
              )}
              <ellipse cx="634" cy="492" rx="145" ry="68" fill="url(#activeHalo)" pointerEvents="none" />
            </g>

            {/* === MAIN MONITOR (3D thick bezel & angled stand — Resume & Bio) === */}
            <g ref={monitorRef} {...hotspotProps("resume", "Main Console", "Resume, Overview & Swift Profile", trimBright)}>
              <polygon points="844,468 872,468 878,504 844,504" fill={trim} />
              <polygon points="862,468 872,468 878,504 862,504" fill={cfg.shadowSplit} />
              <polygon points="808,503 820,496 906,496 914,503" fill={cabinetTop} stroke={trim} strokeWidth="1" />
              <rect x="808" y="503" width="106" height="6" rx="2" fill="#181c22" stroke={trim} strokeWidth="0.9" />
              {/* Extruded 3D monitor chassis — crisp shared corner */}
              <polygon points="996,346 1008,338 1008,470 996,478" fill={cabinetSide} stroke={trimDark} strokeWidth="1" />
              <polygon points="720,346 732,338 1008,338 996,346" fill={cabinetTop} stroke={trim} strokeWidth="1" />
              <rect x="720" y="346" width="276" height="132" rx="4" fill={cabinetFill} stroke={trim} strokeWidth="2.8" />
              <rect x="730" y="356" width="256" height="112" rx="3" fill={screenFill} />
              {/* Crisp diagonal glass sheen */}
              <polygon points="730,356 842,356 776,468 730,468" fill={trimBright} opacity="0.04" pointerEvents="none" />
              <circle cx="745" cy="368" r="3" fill={kwColor} />
              <circle cx="755" cy="368" r="3" fill={trimBright} />
              <circle cx="765" cy="368" r="3" fill={strColor} />
              <text x="746" y="395" fill={kwColor} fontSize="11.5" fontFamily="monospace">struct</text>
              <text x="798" y="395" fill={trimBright} fontSize="11.5" fontFamily="monospace">Vaidik &#123;</text>
              <text x="760" y="414" fill={textLight} fontSize="10" fontFamily="monospace">iOS · macOS · Swift 6</text>
              <text x="760" y="432" fill={strColor} fontSize="10" fontFamily="monospace">&quot;XMPP · GSoC · Prav&quot;</text>
              <text x="746" y="450" fill={trimBright} fontSize="11.5" fontFamily="monospace">&#125;</text>
              {/* 3D keyboard & mouse */}
              <polygon points="800,522 810,512 918,512 928,522" fill="#181f29" stroke={trim} strokeWidth="1.1" />
              <rect x="800" y="522" width="128" height="4" fill="#0b0f14" />
              <ellipse cx="960" cy="517" rx="11" ry="4.8" fill="#1c222b" stroke={trim} strokeWidth="1" />
            </g>

            {/* === TABLET & HANDSET (3D side bevels — Apps) === */}
            <g ref={tabletRef} {...hotspotProps("apps", "Tablet & Handset", "Featured Apps — NxtLAP · Briefly", trimBright)}>
              <polygon points="1080,408 1086,412 1086,502 1080,498" fill={cabinetSide} />
              <rect x="1004" y="408" width="76" height="90" rx="5" fill={cabinetFill} stroke={trim} strokeWidth="2" />
              <rect x="1011" y="416" width="62" height="74" rx="2" fill="#050b12" />
              <rect x="1019" y="427" width="20" height="20" rx="3" fill={isTron ? "#032630" : "#8f2939"} stroke={trim} strokeWidth="0.9" />
              <rect x="1045" y="427" width="20" height="20" rx="3" fill={isTron ? "#210e02" : "#286659"} stroke={trim} strokeWidth="0.9" />
              <rect x="1019" y="456" width="46" height="6" rx="2" fill={trimDark} />
              <rect x="1019" y="468" width="32" height="6" rx="2" fill={trimDark} opacity="0.65" />

              <polygon points="1122,434 1127,438 1127,498 1122,494" fill={cabinetSide} />
              <rect x="1088" y="434" width="34" height="60" rx="4" fill={cabinetFill} stroke={trim} strokeWidth="2" />
              <rect x="1093" y="441" width="24" height="46" rx="1.5" fill="#050b12" />
              <rect x="1099" y="452" width="12" height="12" rx="2" fill={trimBright} opacity="0.92" />
            </g>

            {/* === NOTE CARD (TWEETS) === */}
            <g ref={tweetsRef} {...hotspotProps("tweets", "Desk Card", "Recent Tweets (@thevaidik_)", trimBright)}>
              <polygon points="598,530 612,504 662,504 648,530" fill={cabinetFill} stroke={trim} strokeWidth="1.3" />
              <text x="630" y="521" textAnchor="middle" fill={trimBright} fontSize="8.5" fontFamily="monospace">@tweets</text>
            </g>

            {/* === LETTER TRAY (CONTACT) === */}
            <g ref={contactRef} {...hotspotProps("contact", "Letter Tray", "Contact & Social Links", textLight)}>
              <polygon points="1076,532 1088,512 1142,512 1130,532" fill={cabinetFill} stroke={trim} strokeWidth="1.3" />
              <rect x="1088" y="502" width="42" height="17" rx="2" fill={isTron ? "#06212c" : "#f5ebd6"} stroke={isTron ? trim : "none"} strokeWidth="1" />
              <polyline points="1088,502 1109,512 1130,502" fill="none" stroke={isTron ? trimBright : "#a6926c"} strokeWidth="1.4" />
              {isDeco && <circle cx="1109" cy="512" r="2.8" fill="#8f2939" />}
            </g>

            {/* === TELESCOPE (3D faceted barrel — Interests) === */}
            <g ref={telescopeRef} {...hotspotProps("interests", "Telescope", "Technical Interests", trimBright)}>
              <ellipse cx="1228" cy="576" rx="44" ry="8" fill={cfg.castShadow} />
              <line x1="1228" y1="432" x2="1194" y2="574" stroke={trimDark} strokeWidth="4.4" strokeLinecap="round" />
              <line x1="1228" y1="432" x2="1262" y2="574" stroke={trimDark} strokeWidth="4.4" strokeLinecap="round" />
              <line x1="1228" y1="432" x2="1228" y2="570" stroke={trim} strokeWidth="2.8" strokeLinecap="round" />
              <g transform="rotate(-32 1228 424)">
                <rect x="1176" y="411" width="110" height="19" rx="3" fill={isDeco ? "url(#brassGrad)" : "#041e2a"} stroke={trimBright} strokeWidth="1.3" />
                <rect x="1176" y="421" width="110" height="9" fill={cfg.shadowSplit} />
                <rect x="1276" y="407" width="18" height="27" rx="2" fill={cabinetFill} stroke={trim} strokeWidth="1.2" />
                <rect x="1164" y="415" width="14" height="11" rx="2" fill={cabinetFill} stroke={trimDark} />
              </g>
            </g>

            {/* === SIDE CREDENZA (3D extruded cabinet — Merged PRs) === */}
            <g ref={credenzaRef} {...hotspotProps("contributions", "Credenza", "Merged Pull Requests (5)", trimSec)}>
              {/* Cast floor shadow */}
              <polygon points="1296,674 1470,674 1502,692 1322,692" fill={cfg.castShadow} />
              {/* Extruded left side & angled top cap */}
              <polygon points="1276,506 1296,514 1296,674 1276,660" fill={cabinetSide} stroke={trimDark} strokeWidth="1.1" />
              <polygon points="1276,506 1448,506 1470,514 1296,514" fill={cabinetTop} stroke={trim} strokeWidth="1.2" />
              <rect x="1296" y="514" width="174" height="160" rx={isDeco ? 6 : 3} fill={cabinetFill} stroke={trim} strokeWidth="2.2" />
              <line x1="1296" y1="514" x2="1470" y2="514" stroke={trimBright} strokeWidth="1.5" opacity="0.82" />
              {[534, 582, 630].map((dy, i) => (
                <g key={dy}>
                  <rect x="1312" y={dy} width="142" height="32" rx={isDeco ? 4 : 2} fill={isTron ? "#041621" : "#1c222c"} stroke={trimDark} strokeWidth="1.1" />
                  <rect x="1312" y={dy + 22} width="142" height="10" fill={cfg.shadowSplit} />
                  <line x1="1348" y1={dy + 16} x2="1420" y2={dy + 16} stroke={trim} strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="1328" cy={dy + 16} r="3.6" fill={i < 2 ? trimSec : trimBright} />
                </g>
              ))}
            </g>
          </g>

          {/* === PLANE 3: 2.5D DEPTH-SORTED FLOOR LAYER (Droids + Movable Umbrel Cube + Table Legs + Chair) === */}
          <g ref={floorPlaneRef}>
            <g id="penthouse-depth-layer">
              {/* Tool Desk 3D Extruded Legs (floor contact y=672) */}
              <g data-depth-y="672" aria-label="tooldesk-legs" pointerEvents="none">
                <rect x="366" y="558" width="9" height="114" fill={cabinetFill} stroke={trim} strokeWidth="0.9" />
                <polygon points="375,558 380,554 380,668 375,672" fill={cabinetSide} />
                <rect x="525" y="558" width="9" height="114" fill={cabinetFill} stroke={trim} strokeWidth="0.9" />
                <polygon points="534,558 539,554 539,668 534,672" fill={cabinetSide} />
              </g>

              {/* Executive Desk 3D Extruded Legs (floor contact y=718) */}
              <g data-depth-y="718" aria-label="execdesk-legs" pointerEvents="none">
                <rect x="610" y="560" width="13" height="158" fill={cabinetFill} stroke={trim} strokeWidth="1" />
                <polygon points="623,560 630,555 630,713 623,718" fill={cabinetSide} />
                <rect x="1102" y="560" width="13" height="158" fill={cabinetFill} stroke={trim} strokeWidth="1" />
                <polygon points="1115,560 1122,555 1122,713 1115,718" fill={cabinetSide} />
              </g>

              {/* Designer Chair 3D Silhouette (interactive spring body, floor contact y=732) */}
              <g ref={chairRef} data-depth-y="732" aria-label="desk-chair" pointerEvents="none">
                <ellipse cx="860" cy="732" rx="68" ry="12" fill={cfg.castShadow} />
                <polygon points="794,616 806,608 918,608 928,616" fill={cabinetTop} stroke={trim} strokeWidth="1" />
                <rect x="794" y="616" width="134" height="14" rx="4" fill={cabinetFill} stroke={trimDark} strokeWidth="1.2" />
                <rect x="852" y="630" width="16" height="68" fill={cabinetSide} stroke={trimDark} strokeWidth="0.8" />
                <line x1="860" y1="698" x2="796" y2="726" stroke={trim} strokeWidth="5.2" strokeLinecap="round" opacity="0.65" />
                <line x1="860" y1="698" x2="924" y2="726" stroke={trimDark} strokeWidth="5.6" strokeLinecap="round" />
                <line x1="860" y1="698" x2="860" y2="732" stroke={trimDark} strokeWidth="5.6" strokeLinecap="round" />
              </g>

              {/* Larger WALL-E (~1.4x) + Server-Streamed Brain + Interactive World + Vacuum + Movable 3D UMBREL Cube */}
              <RoomDroids
                ref={droidsRef}
                theme={theme}
                activeObject={activeObject}
                worldRefs={worldRefs}
                bubbleRef={bubbleRef}
                chatAnchorRef={chatAnchorRef}
                onToggleLamp={() => setMoodAlt((v) => !v)}
                onOpenServer={() => onSelect("server")}
                onHoverWalle={handleWalleHover}
                onThinkingChange={setIsThinking}
                onServerStatus={setServerStatus}
                onBubbleText={setBubbleText}
                onHoverServer={(hovering) =>
                  setHovered(
                    hovering
                      ? { prop: "Umbrel Server Cube", label: "Self-Hosted Stack Specs", color: trimSec }
                      : null
                  )
                }
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Auto-wrapping HTML Speech Bubble + Thinking indicator anchored above WALL-E */}
      <div
        ref={bubbleRef}
        className="fixed top-0 left-0 z-20 pointer-events-none"
        style={{ display: bubbleText || isThinking ? "block" : "none" }}
      >
        <div
          className={`relative max-w-[235px] px-3 py-1.5 rounded-2xl bg-[#0a0d14]/95 border ${cfg.hudBorder} shadow-2xl text-[11px] leading-snug font-mono break-words text-center`}
          style={{ color: isTron ? "#e0fbff" : "#fef3c7" }}
        >
          {bubbleText ? (
            bubbleText
          ) : (
            <span className="inline-flex items-center gap-1.5 opacity-90">
              <span>Thinking</span>
              <span className="inline-flex gap-0.5">
                <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "120ms" }} />
                <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "240ms" }} />
              </span>
            </span>
          )}
          <span
            className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#0a0d14]/95 border-r border-b"
            style={{ borderColor: isTron ? "rgba(0,240,255,0.55)" : "rgba(216,179,106,0.45)" }}
          />
        </div>
      </div>

      {/* Inline "Chat with me" hover pill directly beneath WALL-E that expands to type */}
      <div
        ref={chatAnchorRef}
        className="fixed top-0 left-0 z-30"
        style={{ display: walleHovered || inlineChatOpen ? "block" : "none" }}
        onMouseEnter={() => handleWalleHover(true)}
        onMouseLeave={() => handleWalleHover(false)}
      >
        {!inlineChatOpen ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInlineChatOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0a0d14]/95 border ${cfg.hudBorder} shadow-xl text-[11px] font-mono ${cfg.hudText} hover:brightness-125 transition-all whitespace-nowrap room-caption-in`}
          >
            <MessageCircle size={12} style={{ color: cfg.accent }} />
            <span>Chat with me</span>
          </button>
        ) : (
          <form
            onSubmit={sendInlineChat}
            onClick={(e) => e.stopPropagation()}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0a0d14]/95 border ${cfg.hudBorder} shadow-2xl w-60 room-caption-in`}
          >
            <input
              ref={inlineInputRef}
              type="text"
              value={inlineChatText}
              onChange={(e) => setInlineChatText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setInlineChatOpen(false);
                }
              }}
              onBlur={() => {
                if (!inlineChatText.trim()) setInlineChatOpen(false);
              }}
              placeholder={chatBusy ? "Thinking..." : "Say something..."}
              disabled={chatBusy}
              className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-white placeholder-[#9ca3af] outline-none"
            />
            <button
              type="submit"
              disabled={chatBusy || !inlineChatText.trim()}
              className={`p-1 rounded-full ${cfg.hudActiveBg} text-white disabled:opacity-40`}
              aria-label="Send message to WALL-E"
            >
              <Send size={11} />
            </button>
            <button
              type="button"
              onClick={() => {
                setInlineChatOpen(false);
                setInlineChatText("");
              }}
              className="p-0.5 text-[#9ca3af] hover:text-white"
              aria-label="Close inline chat"
            >
              <X size={11} />
            </button>
          </form>
        )}
      </div>

      {/* === PROMINENT TOP-CENTER SWITCHER: ROOM | PORTFOLIO === */}
      <div
        className={`fixed top-3.5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 p-1 rounded-full bg-black/70 border ${cfg.hudBorder} shadow-2xl`}
        role="tablist"
        aria-label="View mode"
      >
        <button
          role="tab"
          aria-selected="true"
          className={`px-5 sm:px-6 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold tracking-wide transition-colors ${cfg.hudActiveBg} ${cfg.hudText}`}
        >
          Room
        </button>
        <button
          role="tab"
          aria-selected="false"
          onClick={onSwitchToList}
          className="px-5 sm:px-6 py-1.5 rounded-full text-xs sm:text-[13px] font-medium tracking-wide text-[#9ca3af] hover:text-white transition-colors"
        >
          Portfolio
        </button>
      </div>

      {/* === FLOATING BORDERLESS CORNER HUD === */}
      <div className="fixed top-4 left-5 z-30 hidden sm:flex items-center gap-2.5 pointer-events-none">
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: cfg.dot, boxShadow: `0 0 8px ${cfg.dot}` }}
        />
        <span
          className={`text-xs sm:text-[13px] font-semibold tracking-[0.26em] uppercase ${cfg.hudText} ${
            isDeco ? "font-serif" : "font-mono"
          }`}
        >
          Vaidik
        </span>
      </div>

      <div className="fixed top-3.5 right-4 z-30 flex items-center gap-1.5">
        {/* WALL-E Live Server Brain Pill */}
        <button
          onClick={() => {
            setBrainOpen((o) => !o);
            setIndexOpen(false);
            setThemeOpen(false);
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
            brainOpen ? cfg.hudActiveBg : "bg-black/50 hover:bg-black/80"
          } ${cfg.hudBorder} ${cfg.hudText}`}
          title="WALL-E Live Server Brain (zero browser download)"
          aria-expanded={brainOpen}
        >
          <Brain size={13} style={{ color: serverStatus === "online" ? "#5cc4ab" : cfg.accent }} />
          <span className="hidden sm:inline">Brain</span>
        </button>

        {/* Theme Selector (2 themes: Art Deco / Tron) */}
        <div className="relative" ref={themeMenuRef}>
          <button
            onClick={() => {
              setThemeOpen((o) => !o);
              setIndexOpen(false);
              setBrainOpen(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
              themeOpen ? cfg.hudActiveBg : "bg-black/50 hover:bg-black/80"
            } ${cfg.hudBorder} ${cfg.hudText}`}
            title="Change penthouse theme"
            aria-expanded={themeOpen}
            aria-haspopup="menu"
          >
            <Palette size={13} style={{ color: cfg.accent }} />
            <span className="hidden sm:inline">{cfg.label}</span>
          </button>

          {themeOpen && (
            <div
              role="menu"
              className={`absolute right-0 mt-2 w-40 rounded-xl ${cfg.modalBg}/95 border ${cfg.modalBorder} shadow-2xl p-1.5 room-modal-in`}
            >
              {themeOrder.map((tId) => {
                const t = themes[tId];
                const active = tId === theme;
                return (
                  <button
                    key={tId}
                    role="menuitem"
                    onClick={() => {
                      onChangeTheme(tId);
                      setThemeOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left ${
                      active ? `${cfg.hudActiveBg} text-white font-medium` : "text-[#d1d5db] hover:bg-white/10"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: t.dot, boxShadow: active ? `0 0 8px ${t.dot}` : "none" }}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={() => setMoodAlt((v) => !v)}
          className={`p-2 rounded-full bg-black/50 hover:bg-black/80 border ${cfg.hudBorder} ${cfg.hudText} transition-colors`}
          title="Toggle accent lighting"
          aria-label="Toggle accent lighting"
        >
          <Lamp size={14} style={{ color: accentPrimary }} />
        </button>

        <button
          onClick={() => {
            setIndexOpen((o) => !o);
            setThemeOpen(false);
            setBrainOpen(false);
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
            indexOpen ? cfg.hudActiveBg : "bg-black/50 hover:bg-black/80"
          } ${cfg.hudBorder} ${cfg.hudText}`}
          title="Open penthouse directory"
        >
          {indexOpen ? <X size={13} /> : <Compass size={13} style={{ color: accentPrimary }} />}
          <span className="hidden sm:inline tracking-wide">Explore</span>
        </button>
      </div>

      {/* WALL-E Living Brain & Optional SmolLM2-135M Local AI Drawer */}
      {brainOpen && (
        <div
          className={`fixed top-14 right-4 z-40 w-72 rounded-xl ${cfg.modalBg}/95 border ${cfg.modalBorder} shadow-2xl p-3 room-modal-in space-y-3`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain size={14} style={{ color: cfg.accent }} />
              <span className="text-[11px] font-mono uppercase tracking-[0.16em]" style={{ color: cfg.accent }}>
                WALL-E Brain
              </span>
            </div>
            <button
              onClick={() => setBrainOpen(false)}
              className="p-1 rounded text-[#9ca3af] hover:text-white"
              aria-label="Close brain panel"
            >
              <X size={13} />
            </button>
          </div>

          {/* Stateless Action + Plain-Text Speech Control */}
          {brainSnap && (
            <div className="flex items-center justify-between text-[10px] font-mono text-[#9ca3af]">
              <span>Target: <span className="text-[#e5e7eb]">{brainSnap.target}</span></span>
              <span>Action: <span className="text-[#e5e7eb]">{brainSnap.action}</span></span>
            </div>
          )}

          {/* Live Server-Streamed Brain Control (0 MB browser download!) */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className={serverStatus === "online" ? "text-[#5cc4ab]" : serverStatus === "connecting" ? "text-[#f2d692]" : "text-[#f87171]"}>
                ● {serverStatus === "online" ? `Live · ${serverModel}` : serverStatus === "connecting" ? "Thinking..." : "Server offline"}
              </span>
              <span className="text-[#6b7280]">0 MB client</span>
            </div>

            <form onSubmit={sendChatToWalle} className="flex items-center gap-1.5">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Tell WALL-E what to do..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white placeholder-[#6b7280] outline-none focus:border-white/40"
                disabled={chatBusy}
              />
              <button
                type="submit"
                disabled={chatBusy || !chatText.trim()}
                className={`p-1.5 rounded-lg border ${cfg.hudBorder} ${cfg.hudActiveBg} text-white disabled:opacity-40`}
                aria-label="Send message to WALL-E"
              >
                <Send size={12} />
              </button>
            </form>

            {chatLog.length > 0 && (
              <div className="space-y-1 max-h-28 overflow-y-auto text-[10px] font-mono">
                {chatLog.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-lg px-2 py-1 break-words ${
                      m.who === "You" ? "bg-white/10 text-white" : "bg-white/5 text-[#d1d5db]"
                    }`}
                  >
                    <span className="text-[#9ca3af] mr-1">{m.who}:</span>
                    {m.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Directory Drawer */}
      {indexOpen && (
        <div
          className={`fixed top-14 right-4 z-40 w-64 rounded-xl ${cfg.modalBg}/95 border ${cfg.modalBorder} shadow-2xl p-2 room-modal-in`}
        >
          <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.18em]" style={{ color: cfg.accent }}>
            Penthouse Directory
          </div>
          <div className="space-y-0.5 max-h-[65vh] overflow-y-auto">
            {roomMeta.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setIndexOpen(false);
                  onSelect(item.id);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-[#f5ebd6] hover:bg-white/10 transition-colors text-left"
              >
                <span className="font-medium">{item.label}</span>
                <span className="text-[10px] font-mono text-[#9ca3af]">{item.prop}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Whisper-clean hover-only bottom-center caption */}
      {hovered && (
        <div
          key={hovered.label}
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-1.5 rounded-full bg-black/85 border ${cfg.hudBorder} text-xs flex items-center gap-2 whitespace-nowrap room-caption-in shadow-xl`}
        >
          <span className="text-[#c7b590]">{hovered.prop}</span>
          <span className="text-[#6b7280]">—</span>
          <span className="font-medium" style={{ color: hovered.color || trimBright }}>
            {hovered.label}
          </span>
        </div>
      )}
    </div>
  );
};

export default RoomScene;
