import type { PenthouseTheme } from "./themes";

interface SceneBackdropsProps {
  theme: PenthouseTheme;
  moodAlt: boolean;
}

// 3D extruded Art Deco monolith towers (front face + receding dark side plane + stepped ziggurat bevels)
const decoTowers = [
  { x: 18, y: 244, w: 94, d: 22, sideDir: 1, tiers: 2, spire: 38, front: "#121a26", side: "#090d14", top: "#1f2a3a" },
  { x: 162, y: 178, w: 112, d: 28, sideDir: 1, tiers: 2, spire: 56, front: "#15202f", side: "#0a0f17", top: "#243245" },
  { x: 344, y: 222, w: 102, d: 24, sideDir: 1, tiers: 2, spire: 40, front: "#111823", side: "#080c12", top: "#1d2736" },
  { x: 520, y: 152, w: 126, d: 32, sideDir: 1, tiers: 3, spire: 68, front: "#172233", side: "#0a1019", top: "#27374f" },
  { x: 742, y: 196, w: 114, d: 26, sideDir: -1, tiers: 2, spire: 52, front: "#141e2d", side: "#090e16", top: "#223044" },
  { x: 964, y: 136, w: 138, d: 34, sideDir: -1, tiers: 3, spire: 88, front: "#192536", side: "#0b111a", top: "#2b3c54" },
  { x: 1200, y: 190, w: 116, d: 28, sideDir: -1, tiers: 2, spire: 46, front: "#141e2c", side: "#090d15", top: "#222f43" },
  { x: 1398, y: 218, w: 142, d: 30, sideDir: -1, tiers: 2, spire: 52, front: "#111925", side: "#080c13", top: "#1f2b3d" },
];

// 3D extruded Tron: Uprising angular citadel monoliths
const tronTowers = [
  { x: 34, y: 224, w: 116, d: 30, sideDir: 1, bevel: 18, c: "#00f0ff", front: "#030b14", side: "#010409" },
  { x: 242, y: 168, w: 128, d: 34, sideDir: 1, bevel: 24, c: "#00f0ff", front: "#04101d", side: "#01050a" },
  { x: 472, y: 204, w: 122, d: 28, sideDir: 1, bevel: 16, c: "#ff6a00", front: "#0d0909", side: "#040305" },
  { x: 696, y: 142, w: 144, d: 38, sideDir: 1, bevel: 28, c: "#00f0ff", front: "#04111f", side: "#01050b" },
  { x: 960, y: 134, w: 158, d: 40, sideDir: -1, bevel: 30, c: "#00f0ff", front: "#051322", side: "#01060c" },
  { x: 1224, y: 184, w: 132, d: 32, sideDir: -1, bevel: 20, c: "#ff6a00", front: "#0f0909", side: "#040305" },
  { x: 1432, y: 212, w: 126, d: 28, sideDir: -1, bevel: 18, c: "#00f0ff", front: "#030b15", side: "#010409" },
];

export const SceneBackdrops = ({ theme, moodAlt }: SceneBackdropsProps) => {
  if (theme === "tron") {
    const gridAccent = moodAlt ? "#ff6a00" : "#00f0ff";
    const gridAlt = moodAlt ? "#00f0ff" : "#ff6a00";
    const rimBright = moodAlt ? "#ffc28f" : "#a8fbff";

    return (
      <g>
        {/* Dramatic graphic-novel sky backdrop */}
        <rect x="-40" y="-30" width="1680" height="620" fill="#010409" />
        <rect x="-40" y="-30" width="1680" height="620" fill="url(#tronHorizon)" />

        {/* Hard-edged Tron: Uprising diagonal light shafts */}
        <polygon points="1090,580 1245,0 1350,0 1165,580" fill={gridAccent} opacity="0.045" pointerEvents="none" />
        <polygon points="360,580 215,0 280,0 415,580" fill={gridAlt} opacity="0.032" pointerEvents="none" />

        {/* Extruded 3D Identity Disc ring monument */}
        <g transform="translate(1206 198)">
          <ellipse cx="10" cy="8" rx="90" ry="86" fill="none" stroke="#032630" strokeWidth="14" opacity="0.7" />
          <circle r="86" fill="#01050b" stroke={gridAccent} strokeWidth="5" opacity="0.78" />
          <circle r="86" fill="none" stroke={rimBright} strokeWidth="1.5" strokeDasharray="160 390" strokeDashoffset="-220" opacity="0.9" />
          <circle r="54" fill="#01040a" stroke={gridAccent} strokeWidth="1.8" opacity="0.45" />
          {/* Hard cel-shadow crescent */}
          <path d="M-54,0 A54,54 0 0 1 54,0 A54,42 0 0 0 -54,0 Z" fill={gridAccent} opacity="0.08" />
        </g>

        {/* Extruded 3D monolith towers with lit front, dark side return, and sharp rim lines */}
        {tronTowers.map((t, i) => {
          const stroke = moodAlt ? (t.c === "#00f0ff" ? "#ff6a00" : "#00f0ff") : t.c;
          const isRightSide = t.sideDir === 1;
          const sideX = isRightSide ? t.x + t.w : t.x;
          const sideOuterX = isRightSide ? sideX + t.d : sideX - t.d;
          const roofTopY = t.y - t.bevel;
          const roofPeakX = isRightSide ? t.x + t.w : t.x;
          const rimX = isRightSide ? t.x + t.w : t.x;

          return (
            <g key={`tr-${i}`}>
              {/* Receding dark side wall */}
              <polygon
                points={`${sideX},${t.y} ${sideOuterX},${t.y + 18} ${sideOuterX},586 ${sideX},586`}
                fill={t.side}
                stroke={stroke}
                strokeWidth="0.9"
                opacity="0.75"
              />
              {/* Front monolith face */}
              <rect x={t.x} y={t.y} width={t.w} height={586 - t.y} fill={t.front} stroke={stroke} strokeWidth="1.4" opacity="0.96" />
              {/* Hard cel-shaded angular bevel cap */}
              <polygon
                points={`${t.x},${t.y} ${t.x + t.w * (isRightSide ? 0.25 : 0.75)},${roofTopY} ${roofPeakX},${roofTopY} ${sideOuterX},${t.y + 18} ${sideX},${t.y}`}
                fill={stroke}
                opacity="0.12"
              />
              <polygon
                points={`${t.x},${t.y} ${t.x + t.w},${t.y} ${t.x + t.w - (isRightSide ? 0 : 12)},${roofTopY} ${t.x + (isRightSide ? 12 : 0)},${roofTopY}`}
                fill={t.front}
                stroke={stroke}
                strokeWidth="1.6"
              />
              {/* Crisp internal architectural circuit ribs */}
              <line x1={t.x + t.w * 0.28} y1={t.y + 24} x2={t.x + t.w * 0.28} y2={580} stroke={stroke} strokeWidth="0.9" opacity="0.18" />
              <line x1={t.x + t.w * 0.72} y1={t.y + 52} x2={t.x + t.w * 0.72} y2={580} stroke={stroke} strokeWidth="0.9" opacity="0.14" />
              {/* Diagonal graphic-novel cel shadow split across tower front */}
              <polygon
                points={`${t.x},${t.y + 90} ${t.x + t.w},${t.y + 20} ${t.x + t.w},586 ${t.x},586`}
                fill="rgba(0,0,0,0.34)"
              />
              {/* Razor-sharp directional rim edge */}
              <line x1={rimX} y1={t.y} x2={rimX} y2={580} stroke={rimBright} strokeWidth="2.1" opacity="0.88" />
              <line x1={t.x} y1={t.y} x2={t.x + t.w} y2={t.y} stroke={stroke} strokeWidth="2.8" />
            </g>
          );
        })}

        {/* Sleek horizon light-cycle ribbon */}
        <line x1="-40" y1="504" x2="1640" y2="504" stroke={gridAlt} strokeWidth="2.2" opacity="0.62" />
        <line x1="-40" y1="504" x2="1640" y2="504" stroke="#ffffff" strokeWidth="0.7" opacity="0.45" />

        {/* Subtle 3D glass mullions (beveled edge) */}
        {[533, 1066].map((mx) => (
          <g key={mx} pointerEvents="none">
            <rect x={mx - 5} y="-30" width="10" height="610" fill="#030a12" />
            <line x1={mx + 5} y1="-30" x2={mx + 5} y2="580" stroke={gridAccent} strokeWidth="1" opacity="0.32" />
          </g>
        ))}

        {/* Perspective 3D Grid Floor */}
        <rect x="-40" y="580" width="1680" height="360" fill="#010409" />
        <polygon points="0,580 1600,580 1600,720 0,720" fill={gridAccent} opacity="0.045" pointerEvents="none" />
        <line x1="-40" y1="580" x2="1640" y2="580" stroke={gridAccent} strokeWidth="2.6" />
        <line x1="-40" y1="580" x2="1640" y2="580" stroke={rimBright} strokeWidth="0.9" opacity="0.75" />

        {[626, 682, 756, 850].map((gy, idx) => (
          <line key={gy} x1="-40" y1={gy} x2="1640" y2={gy} stroke={gridAccent} strokeWidth="1.1" opacity={0.18 + idx * 0.08} />
        ))}
        {[-4, -2.5, -1, 0, 1, 2.5, 4].map((step) => (
          <line
            key={step}
            x1={800 + step * 145}
            y1="580"
            x2={800 + step * 335}
            y2="920"
            stroke={gridAccent}
            strokeWidth="1"
            opacity="0.24"
          />
        ))}

        {/* Extruded 3D floor dais / rug platform */}
        <polygon points="300,822 414,634 1196,634 1310,822" fill="#020c14" stroke={gridAccent} strokeWidth="1.6" />
        <polygon points="300,822 1310,822 1310,830 300,830" fill="#010509" stroke={gridAccent} strokeWidth="1" opacity="0.75" />
        <polygon points="324,812 428,644 1182,644 1286,812" fill="none" stroke={gridAccent} strokeWidth="0.8" opacity="0.32" />
      </g>
    );
  }

  // === DEFAULT: TRON: UPRISING CEL-SHADED ART DECO / STREAMLINE MODERNE ===
  const brass = "#d8b36a";
  const rimGold = "#fff0c4";

  return (
    <g>
      <rect x="-40" y="-30" width="1680" height="620" fill="url(#decoSky)" />
      <rect x="-40" y="-30" width="1680" height="620" fill="url(#decoHorizon)" />

      {/* Crisp graphic-novel searchlight cones (hard cel edges, zero blur) */}
      <polygon points="435,580 295,-20 390,-20 475,580" fill="url(#beamGrad)" opacity="0.44" pointerEvents="none" />
      <polygon points="1095,580 1205,-20 1310,-20 1150,580" fill="url(#beamGrad)" opacity="0.38" pointerEvents="none" />

      {/* Graphic-novel ivory moon with crisp dark crescent cel shadow & brass orbital ring */}
      <g transform="translate(1216 192)">
        <circle r="90" fill="none" stroke={brass} strokeWidth="1.2" opacity="0.28" />
        <circle r="76" fill="none" stroke={brass} strokeWidth="0.8" strokeDasharray="90 220" opacity="0.45" />
        <circle r="54" fill="#f7ebd2" opacity="0.96" />
        <path d="M-40,-36 A54,54 0 1 0 38,38 A48,48 0 0 1 -40,-36 Z" fill="#c9b489" opacity="0.45" />
      </g>

      {/* Extruded 3D ziggurat Art Deco monoliths */}
      {decoTowers.map((t, i) => {
        const isRightSide = t.sideDir === 1;
        const sideX = isRightSide ? t.x + t.w : t.x;
        const sideOuterX = isRightSide ? sideX + t.d : sideX - t.d;
        const topBaseY = t.y + 42;
        const rimX = isRightSide ? t.x + t.w : t.x;

        return (
          <g key={`d-${i}`}>
            {/* Receding dark side return */}
            <polygon
              points={`${sideX},${topBaseY} ${sideOuterX},${topBaseY + 18} ${sideOuterX},590 ${sideX},590`}
              fill={t.side}
            />
            {/* Front lit facade */}
            <rect x={t.x} y={topBaseY} width={t.w} height={590 - topBaseY} fill={t.front} />
            {/* Hard cel-shadow diagonal cut */}
            <polygon
              points={`${t.x},${topBaseY + 80} ${t.x + t.w},${topBaseY + 18} ${t.x + t.w},590 ${t.x},590`}
              fill="rgba(4,7,12,0.38)"
            />
            {/* Extruded stepped ziggurat tiers */}
            {Array.from({ length: t.tiers }).map((_, tier) => {
              const inset = (tier + 1) * 14;
              const tw = Math.max(22, t.w - inset * 2);
              const tx = t.x + inset;
              const ty = topBaseY - (tier + 1) * 20;
              const tSideX = isRightSide ? tx + tw : tx;
              const tSideOuter = isRightSide ? tSideX + t.d * 0.65 : tSideX - t.d * 0.65;
              return (
                <g key={tier}>
                  <polygon
                    points={`${tSideX},${ty} ${tSideOuter},${ty + 9} ${tSideOuter},${ty + 29} ${tSideX},${ty + 20}`}
                    fill={t.side}
                  />
                  <rect x={tx} y={ty} width={tw} height="22" fill={t.front} />
                  <polygon
                    points={`${tx},${ty} ${tx + tw},${ty} ${tx + tw + (isRightSide ? t.d * 0.65 : 0)},${ty + (isRightSide ? 9 : 0)} ${tx + (isRightSide ? 0 : -t.d * 0.65)},${ty + (isRightSide ? 0 : 9)}`}
                    fill={t.top}
                  />
                  <line x1={tx} y1={ty} x2={tx + tw} y2={ty} stroke={brass} strokeWidth="1" opacity="0.52" />
                </g>
              );
            })}
            {/* Faceted brass spire */}
            <polygon
              points={`${t.x + t.w / 2 - 4},${topBaseY - t.tiers * 20} ${t.x + t.w / 2},${topBaseY - t.tiers * 20 - t.spire} ${t.x + t.w / 2},${topBaseY - t.tiers * 20}`}
              fill="#f2d692"
              opacity="0.9"
            />
            <polygon
              points={`${t.x + t.w / 2},${topBaseY - t.tiers * 20} ${t.x + t.w / 2},${topBaseY - t.tiers * 20 - t.spire} ${t.x + t.w / 2 + 4},${topBaseY - t.tiers * 20}`}
              fill="#8f6c2f"
              opacity="0.9"
            />
            {/* Minimalist vertical amber slit lights */}
            <rect x={t.x + t.w * 0.3} y={t.y + 88} width="5" height="32" rx="1.5" fill="#f2d692" opacity="0.34" />
            <rect x={t.x + t.w * 0.64} y={t.y + 132} width="5" height="26" rx="1.5" fill="#f2d692" opacity="0.24" />
            {/* Razor rim edge facing the moon/horizon light */}
            <line x1={rimX} y1={topBaseY} x2={rimX} y2={585} stroke={rimGold} strokeWidth="1.3" opacity="0.45" />
          </g>
        );
      })}

      {/* 3D beveled panoramic glass mullions */}
      {[533, 1066].map((mx) => (
        <g key={mx} pointerEvents="none">
          <rect x={mx - 6} y="-30" width="12" height="610" fill="#090d13" />
          <line x1={mx + 6} y1="-30" x2={mx + 6} y2="580" stroke={brass} strokeWidth="1.2" opacity="0.36" />
        </g>
      ))}

      {/* Calm dark floor with crisp horizon reflection band & stepped brass molding */}
      <rect x="-40" y="580" width="1680" height="360" fill="url(#decoFloor)" />
      <polygon points="0,580 1600,580 1600,820 0,820" fill="url(#decoFloorGlow)" pointerEvents="none" />
      <line x1="-40" y1="580" x2="1640" y2="580" stroke="url(#brassGrad)" strokeWidth="2.8" opacity="0.72" />
      <line x1="-40" y1="580" x2="1640" y2="580" stroke={rimGold} strokeWidth="0.9" opacity="0.45" />

      {/* Subtle perspective floor seam lines */}
      {[-3, -1, 1, 3].map((s) => (
        <line
          key={s}
          x1={800 + s * 170}
          y1="580"
          x2={800 + s * 360}
          y2="920"
          stroke={brass}
          strokeWidth="0.7"
          opacity="0.1"
        />
      ))}

      {/* Extruded 3D emerald rug slab with brass bevel edge */}
      <polygon points="294,822 414,634 1196,634 1316,822" fill="#0e2622" stroke="#d8b36a" strokeWidth="1.6" opacity="0.96" />
      <polygon points="294,822 1316,822 1316,831 294,831" fill="#081614" stroke="#8a6a32" strokeWidth="1" />
      <polygon points="318,810 426,645 1184,645 1292,810" fill="none" stroke="#f2d692" strokeWidth="0.8" opacity="0.32" />
    </g>
  );
};
