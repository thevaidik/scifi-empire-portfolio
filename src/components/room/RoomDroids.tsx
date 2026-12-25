import { useEffect, useImperativeHandle, useRef, useState, forwardRef, type KeyboardEvent, type RefObject } from "react";
import type { RoomObjectId } from "@/data/portfolioData";
import { WalleBrain, WORLD_ANCHORS, type BrainSnapshot, type WorldPlan } from "./walleBrain";
import { streamWalleAction, type WorldCommand } from "./walleWorldClient";
import type { PenthouseTheme } from "./themes";

export interface WorldPropRefs {
  plant: RefObject<SVGGElement>;
  bookshelf: RefObject<SVGGElement>;
  tooldesk: RefObject<SVGGElement>;
  lamp: RefObject<SVGGElement>;
  monitor: RefObject<SVGGElement>;
  tablet: RefObject<SVGGElement>;
  tweets: RefObject<SVGGElement>;
  contact: RefObject<SVGGElement>;
  telescope: RefObject<SVGGElement>;
  credenza: RefObject<SVGGElement>;
  chair: RefObject<SVGGElement>;
}

export interface RoomDroidsHandle {
  getSnapshot: () => BrainSnapshot;
  getStateSummary: () => string;
  applyCommand: (cmd: WorldCommand) => void;
  say: (msg: string, durationMs?: number) => void;
  triggerServerAct: (
    trigger: "greet" | "autonomy" | "clicked" | "chat" | "modal",
    message?: string,
    opts?: { touchZone?: "head" | "body" | "treads"; touchStreak?: number }
  ) => Promise<WorldCommand | null>;
}

interface RoomDroidsProps {
  theme: PenthouseTheme;
  activeObject: RoomObjectId | null;
  worldRefs: WorldPropRefs;
  bubbleRef: RefObject<HTMLDivElement>;
  chatAnchorRef: RefObject<HTMLDivElement>;
  onToggleLamp: () => void;
  onOpenServer: () => void;
  onHoverServer: (hovering: boolean) => void;
  onHoverWalle?: (hovering: boolean) => void;
  onThinkingChange?: (thinking: boolean) => void;
  onServerStatus?: (status: "connecting" | "online" | "offline") => void;
  onBubbleText?: (text: string | null) => void;
}

// Cryptographically random float in [min, max)
function rand(min: number, max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return min + (buf[0] / 0x100000000) * (max - min);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Full-penthouse open-world floor bounds (WALL-E can roam everywhere!)
const VAC_BOUNDS = { minX: 145, maxX: 1415, minY: 642, maxY: 830 };
const WALLE_BOUNDS = { minX: 118, maxX: 1450, minY: 622, maxY: 838 };
const UMBREL_BOUNDS = { minX: 340, maxX: 1265, minY: 654, maxY: 800 };
const UMBREL_HOME = { x: 1028, y: 696 };
const CHAIR_HOME = { x: 860, y: 732 };

// Fixed slender desk leg collision points
const STATIC_OBSTACLES = [
  { x: 616, y: 718, r: 22 },
  { x: 1108, y: 718, r: 22 },
  { x: 372, y: 672, r: 18 },
  { x: 530, y: 672, r: 18 },
];

type VacMode = "cruise" | "spiral" | "backup" | "turn" | "pause";

const RoomDroids = forwardRef<RoomDroidsHandle, RoomDroidsProps>(
  ({ theme, activeObject, worldRefs, bubbleRef, chatAnchorRef, onToggleLamp, onOpenServer, onHoverServer, onHoverWalle, onThinkingChange, onServerStatus, onBubbleText }, ref) => {
    const brainRef = useRef<WalleBrain | null>(null);
    const pointerSvgRef = useRef({ x: 800, y: 450, active: false, lastMove: 0 });
    const lastModalRef = useRef<RoomObjectId | null>(null);
    const streamAbortRef = useRef<AbortController | null>(null);
    const streamBusyRef = useRef(false);
    const lampCooldownRef = useRef(0);
    const bumpCooldownRef = useRef(0);
    const stuckCheckRef = useRef({ x: 940, y: 670, timer: 0 });

    // Movable 3D UMBREL server cube refs
    const umbrelGroupRef = useRef<SVGGElement>(null);
    const umbrelBodyRef = useRef<SVGGElement>(null);
    const umbrelShadowRef = useRef<SVGEllipseElement>(null);
    const umbrelLedRef = useRef<SVGCircleElement>(null);

    // Robot Vacuum refs
    const vacGroupRef = useRef<SVGGElement>(null);
    const vacBrushRef = useRef<SVGGElement>(null);
    const vacDirRef = useRef<SVGGElement>(null);

    // WALL-E articulated 3D refs
    const walleGroupRef = useRef<SVGGElement>(null);
    const walleBodyRef = useRef<SVGGElement>(null);
    const walleCubeSideRRef = useRef<SVGPolygonElement>(null);
    const walleCubeSideLRef = useRef<SVGPolygonElement>(null);
    const walleCubeTopRef = useRef<SVGPolygonElement>(null);
    const walleNeckRef = useRef<SVGGElement>(null);
    const walleHeadRef = useRef<SVGGElement>(null);
    const walleLeftEyeRef = useRef<SVGGElement>(null);
    const walleRightEyeRef = useRef<SVGGElement>(null);
    const walleLeftPupilRef = useRef<SVGCircleElement>(null);
    const walleRightPupilRef = useRef<SVGCircleElement>(null);
    const walleLeftLidRef = useRef<SVGRectElement>(null);
    const walleRightLidRef = useRef<SVGRectElement>(null);
    const walleLeftArmRef = useRef<SVGGElement>(null);
    const walleRightArmRef = useRef<SVGGElement>(null);
    const walleTreadLGroupRef = useRef<SVGGElement>(null);
    const walleTreadRGroupRef = useRef<SVGGElement>(null);
    const walleTreadLRef = useRef<SVGGElement>(null);
    const walleTreadRRef = useRef<SVGGElement>(null);
    const walleFaceDetailsRef = useRef<SVGGElement>(null);
    const walleArmLWrapRef = useRef<SVGGElement>(null);
    const walleArmRWrapRef = useRef<SVGGElement>(null);
    const walleBatteryBarRef = useRef<SVGRectElement>(null);

    const walleBubbleTimer = useRef<number>();

    // Delete any leftover Transformers.js cache from older builds
    useEffect(() => {
      if (typeof caches !== "undefined") {
        caches.delete("transformers-cache").catch(() => {});
      }
    }, []);

    // Rigid-body UMBREL cube state
    const umbrelPhys = useRef({
      x: UMBREL_HOME.x,
      y: UMBREL_HOME.y,
      vx: 0,
      vy: 0,
      liftY: 0,
      liftVel: 0,
      rockAngle: 0,
      rockVel: 0,
      ledFlash: 0,
      heldByWalle: false,
    });

    // Interactive spring state for ALL other room props
    const propFx = useRef({
      chairX: 0, // horizontal offset from CHAIR_HOME.x
      chairVx: 0,
      chairTilt: 0,
      chairTiltV: 0,
      plantTilt: 0,
      plantTiltV: 0,
      bookshelfTilt: 0,
      bookshelfTiltV: 0,
      tooldeskPulse: 0,
      lampTilt: 0,
      lampTiltV: 0,
      monitorPulse: 0,
      tabletTilt: 0,
      tabletTiltV: 0,
      tweetsTilt: 0,
      tweetsTiltV: 0,
      contactTilt: 0,
      contactTiltV: 0,
      telescopeTilt: 0,
      telescopeTiltV: 0,
      credenzaX: 0,
      credenzaVx: 0,
    });

    const vacPhys = useRef({
      x: rand(350, 680),
      y: rand(712, 792),
      angle: rand(-Math.PI, Math.PI),
      speed: 0,
      targetSpeed: 56,
      angVel: 0,
      brushAngle: 0,
      mode: "cruise" as VacMode,
      modeTimer: rand(2.2, 5.0),
      spiralRadius: 1,
      turnDir: 1,
    });

    const wallePhys = useRef({
      x: UMBREL_HOME.x - 86,
      y: UMBREL_HOME.y - 26,
      vx: 0,
      vy: 0,
      tx: UMBREL_HOME.x - 76,
      ty: UMBREL_HOME.y - 32,
      facing: 0.78,
      facingScale: 0.78,
      maxSpeed: 74,
      plan: {
        target: "umbrel",
        action: "push",
        eyes: "curious",
        arms: "reach",
        duration: 4.5,
        source: "bt",
      } as WorldPlan,
      modeTimer: 4.5,
      playSide: -1,
      playPhase: 0,
      interactedThisPlan: false,
      spinAngle: 0,
      crouchY: 0,
      tilt: 0,
      tiltVel: 0,
      bounceY: 0,
      bounceVel: 0,
      treadOffset: 0,
      rumblePhase: 0,
      neckLift: -2,
      neckTarget: -2,
      eyeTilt: 6,
      eyeTiltTarget: 6,
      pupilX: 1.5,
      pupilY: 0.5,
      pupilTargetX: 1.5,
      pupilTargetY: 0.5,
      pupilTimer: rand(0.9, 2.0),
      blinkTimer: rand(2.4, 5.0),
      blinkProgress: 0,
      leftArmAngle: 8,
      rightArmAngle: -8,
      armWaveTimer: 0,
      batteryPulse: 0.9,
    });

    const showWalleSay = (msg: string, duration = 4800) => {
      const cleaned = msg.trim();
      if (!cleaned) return;
      onBubbleText?.(cleaned);
      if (walleBubbleTimer.current) window.clearTimeout(walleBubbleTimer.current);
      walleBubbleTimer.current = window.setTimeout(() => onBubbleText?.(null), duration);
    };

    const triggerServerAct = async (
      trigger: "greet" | "autonomy" | "clicked" | "chat" | "modal",
      message?: string,
      opts?: { touchZone?: "head" | "body" | "treads"; touchStreak?: number }
    ): Promise<WorldCommand | null> => {
      if (streamBusyRef.current && trigger === "autonomy") return null;
      streamAbortRef.current?.abort();
      const abort = new AbortController();
      streamAbortRef.current = abort;
      streamBusyRef.current = true;
      onServerStatus?.("connecting");
      onBubbleText?.(null);
      onThinkingChange?.(true);

      const cmd = await streamWalleAction({
        trigger,
        message,
        touchZone: opts?.touchZone,
        touchStreak: opts?.touchStreak,
        signal: abort.signal,
        onMove: (moveCmd) => {
          // WALL-E starts moving immediately, decoupled from text generation!
          brainRef.current?.applyServerCommand(moveCmd);
        },
        onToken: (textSoFar) => {
          if (textSoFar) {
            onThinkingChange?.(false);
            onBubbleText?.(textSoFar);
          }
        },
        onCommand: (command) => {
          onThinkingChange?.(false);
          onServerStatus?.("online");
          brainRef.current?.applyServerCommand(command);
          if (command.say) showWalleSay(command.say, 5600);
        },
        onError: () => {
          onThinkingChange?.(false);
          onServerStatus?.("offline");
        },
      });

      onThinkingChange?.(false);
      streamBusyRef.current = false;
      return cmd;
    };

    useImperativeHandle(ref, () => ({
      getSnapshot: () =>
        brainRef.current?.getSnapshot() ?? {
          mood: "curious",
          target: "umbrel",
          action: "push",
          touches: 0,
          lastLine: "",
        },
      getStateSummary: () => brainRef.current?.getStateSummary() ?? "curious",
      applyCommand: (cmd: WorldCommand) => {
        brainRef.current?.applyServerCommand(cmd);
        if (cmd.say) showWalleSay(cmd.say, 5600);
      },
      say: (msg: string, durationMs = 4800) => showWalleSay(msg, durationMs),
      triggerServerAct,
    }));

    // Initial visitor greeting + periodic stateless escape thoughts
    useEffect(() => {
      const bootTimer = window.setTimeout(() => {
        if (!document.hidden) triggerServerAct("greet");
      }, 1400);
      const interval = window.setInterval(() => {
        if (!document.hidden && !streamBusyRef.current) {
          triggerServerAct("autonomy");
        }
      }, 22000);
      return () => {
        window.clearTimeout(bootTimer);
        window.clearInterval(interval);
        streamAbortRef.current?.abort();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // React physically + ask server LLM when visitor opens a room modal
    useEffect(() => {
      if (activeObject && activeObject !== lastModalRef.current) {
        brainRef.current?.notifyModalOpened(activeObject);
        triggerServerAct("modal", `Visitor just opened ${activeObject}`);
      }
      lastModalRef.current = activeObject;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeObject]);

    // Passive cursor perception
    useEffect(() => {
      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const svg = walleGroupRef.current?.ownerSVGElement;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerSvgRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 1600,
          y: ((e.clientY - rect.top) / rect.height) * 900,
          active: true,
          lastMove: performance.now(),
        };
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      return () => window.removeEventListener("pointermove", onPointerMove);
    }, []);

    // Trigger physical prop animation when WALL-E interacts with ANY item in the room
    const stimulateProp = (target: WorldTarget | "coords", dir = 1, action?: string) => {
      const fx = propFx.current;
      switch (target) {
        case "plant":
          fx.plantTiltV += dir * 95;
          break;
        case "bookshelf":
          fx.bookshelfTiltV += dir * 24;
          break;
        case "tooldesk":
          fx.tooldeskPulse = 1;
          break;
        case "lamp":
          fx.lampTiltV += dir * 65;
          if ((action === "toggleLamp" || action === "tap" || action === "boop") && lampCooldownRef.current <= 0) {
            lampCooldownRef.current = 4.0;
            onToggleLamp();
          }
          break;
        case "monitor":
          fx.monitorPulse = 1;
          break;
        case "tablet":
          fx.tabletTiltV += dir * 48;
          break;
        case "tweets":
          fx.tweetsTiltV += dir * 60;
          break;
        case "contact":
          fx.contactTiltV += dir * 56;
          break;
        case "telescope":
          fx.telescopeTiltV += dir * 44;
          break;
        case "credenza":
          fx.credenzaVx += dir * 32;
          break;
        case "chair":
          fx.chairVx += dir * 64;
          fx.chairTiltV += dir * 36;
          break;
        case "umbrel":
          umbrelPhys.current.rockVel += dir * 120;
          umbrelPhys.current.vx += dir * 42;
          umbrelPhys.current.ledFlash = 1;
          break;
        default:
          break;
      }
    };

    // 60fps requestAnimationFrame world physics & articulated animation loop
    useEffect(() => {
      let rafId = 0;
      let lastTime = performance.now();
      let lastOrderKey = "";

      if (!brainRef.current) brainRef.current = new WalleBrain();
      const brain = brainRef.current;

      const applyPlan = (w: typeof wallePhys.current, u: typeof umbrelPhys.current, plan: WorldPlan) => {
        w.plan = plan;
        w.modeTimer = plan.duration;
        w.playPhase = 0;
        w.interactedThisPlan = false;
        w.maxSpeed = plan.speed ?? rand(62, 88);
        w.playSide = u.x > 880 ? 1 : u.x < 640 ? -1 : rand(0, 1) > 0.5 ? 1 : -1;

        if (plan.hop || plan.action === "hop" || plan.action === "dance") w.bounceVel = -64;
        if (plan.action === "wave") w.armWaveTimer = Math.min(plan.duration, 2.8);

        // Eyes target
        if (plan.eyes === "happy" || plan.eyes === "curious") w.eyeTiltTarget = 8;
        else if (plan.eyes === "shy" || plan.eyes === "sleepy") w.eyeTiltTarget = -12;
        else if (plan.eyes === "surprised") w.eyeTiltTarget = 13;
        else if (plan.eyes === "focused") w.eyeTiltTarget = 3;
        else w.eyeTiltTarget = 4;

        // Neck target
        w.neckTarget =
          plan.action === "nap"
            ? 10
            : plan.action === "crouch" || plan.action === "hideBehind"
            ? 8
            : plan.action === "stare" || plan.target === "moon" || plan.target === "window"
            ? -8
            : -2;
      };

      const stepSpring = (val: number, vel: number, k: number, damp: number, dt: number): [number, number] => {
        const nextVel = (vel - val * k * dt) * Math.exp(-damp * dt);
        return [val + nextVel * dt, nextVel];
      };

      const tick = (now: number) => {
        rafId = requestAnimationFrame(tick);
        if (document.hidden) {
          lastTime = now;
          return;
        }

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        if (dt <= 0) return;

        if (lampCooldownRef.current > 0) lampCooldownRef.current = Math.max(0, lampCooldownRef.current - dt);
        if (bumpCooldownRef.current > 0) bumpCooldownRef.current = Math.max(0, bumpCooldownRef.current - dt);

        const v = vacPhys.current;
        const w = wallePhys.current;
        const u = umbrelPhys.current;
        const fx = propFx.current;

        // === 1. UPDATE INTERACTABLE PROP SPRINGS ===
        [fx.chairX, fx.chairVx] = stepSpring(fx.chairX, fx.chairVx, 14, 3.8, dt);
        [fx.chairTilt, fx.chairTiltV] = stepSpring(fx.chairTilt, fx.chairTiltV, 58, 5.2, dt);
        [fx.plantTilt, fx.plantTiltV] = stepSpring(fx.plantTilt, fx.plantTiltV, 42, 3.2, dt);
        [fx.bookshelfTilt, fx.bookshelfTiltV] = stepSpring(fx.bookshelfTilt, fx.bookshelfTiltV, 120, 7.5, dt);
        [fx.lampTilt, fx.lampTiltV] = stepSpring(fx.lampTilt, fx.lampTiltV, 62, 4.2, dt);
        [fx.tabletTilt, fx.tabletTiltV] = stepSpring(fx.tabletTilt, fx.tabletTiltV, 70, 5.0, dt);
        [fx.tweetsTilt, fx.tweetsTiltV] = stepSpring(fx.tweetsTilt, fx.tweetsTiltV, 55, 4.4, dt);
        [fx.contactTilt, fx.contactTiltV] = stepSpring(fx.contactTilt, fx.contactTiltV, 55, 4.4, dt);
        [fx.telescopeTilt, fx.telescopeTiltV] = stepSpring(fx.telescopeTilt, fx.telescopeTiltV, 24, 3.6, dt);
        [fx.credenzaX, fx.credenzaVx] = stepSpring(fx.credenzaX, fx.credenzaVx, 48, 5.5, dt);
        fx.tooldeskPulse = Math.max(0, fx.tooldeskPulse - dt * 1.4);
        fx.monitorPulse = Math.max(0, fx.monitorPulse - dt * 1.4);

        const chairLiveX = CHAIR_HOME.x + fx.chairX;

        // === 2. MOVABLE 3D UMBREL SERVER CUBE ===
        u.heldByWalle = false;
        u.ledFlash = Math.max(0, u.ledFlash - dt * 2.2);
        u.vx *= Math.exp(-3.4 * dt);
        u.vy *= Math.exp(-3.8 * dt);
        u.x += u.vx * dt;
        u.y += u.vy * dt;

        if (u.x < UMBREL_BOUNDS.minX) {
          u.x = UMBREL_BOUNDS.minX;
          u.vx = Math.abs(u.vx) * 0.45;
          u.rockVel += 38;
        } else if (u.x > UMBREL_BOUNDS.maxX) {
          u.x = UMBREL_BOUNDS.maxX;
          u.vx = -Math.abs(u.vx) * 0.45;
          u.rockVel -= 38;
        }
        if (u.y < UMBREL_BOUNDS.minY) {
          u.y = UMBREL_BOUNDS.minY;
          u.vy = Math.abs(u.vy) * 0.45;
        } else if (u.y > UMBREL_BOUNDS.maxY) {
          u.y = UMBREL_BOUNDS.maxY;
          u.vy = -Math.abs(u.vy) * 0.45;
        }
        for (const ob of STATIC_OBSTACLES) {
          const dx = u.x - ob.x;
          const dy = (u.y - ob.y) * 1.4;
          const dist = Math.hypot(dx, dy);
          const minDist = ob.r + 44;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            u.x += nx * (minDist - dist);
            u.y += (ny * (minDist - dist)) / 1.4;
            u.vx = nx * Math.max(Math.abs(u.vx) * 0.4, 18);
            u.rockVel += -nx * 35;
          }
        }
        [u.rockAngle, u.rockVel] = stepSpring(u.rockAngle, u.rockVel, 68, 5.4, dt);

        // === 3. ROBOT VACUUM ===
        v.modeTimer -= dt;
        if (v.modeTimer <= 0) {
          if (v.mode === "backup") {
            v.mode = "turn";
            v.turnDir = rand(0, 1) > 0.5 ? 1 : -1;
            v.modeTimer = rand(0.45, 1.05);
            v.targetSpeed = 0;
          } else if (v.mode === "turn") {
            v.mode = "cruise";
            v.targetSpeed = rand(48, 70);
            v.modeTimer = rand(2.6, 5.6);
          } else {
            const roll = rand(0, 1);
            if (roll < 0.22) {
              v.mode = "spiral";
              v.spiralRadius = 0.6;
              v.turnDir = rand(0, 1) > 0.5 ? 1 : -1;
              v.targetSpeed = rand(44, 58);
              v.modeTimer = rand(3.2, 5.8);
            } else if (roll < 0.34) {
              v.mode = "pause";
              v.targetSpeed = 0;
              v.modeTimer = rand(1.0, 2.2);
            } else {
              v.mode = "cruise";
              v.targetSpeed = rand(46, 72);
              v.angVel = rand(-0.22, 0.22);
              v.modeTimer = rand(2.4, 5.4);
            }
          }
        }

        let desiredAngVel = 0;
        if (v.mode === "cruise") desiredAngVel = v.angVel + Math.sin(now * 0.0011) * 0.14;
        else if (v.mode === "spiral") {
          v.spiralRadius = Math.min(v.spiralRadius + dt * 0.38, 4.2);
          desiredAngVel = (v.turnDir * 2.1) / v.spiralRadius;
        } else if (v.mode === "backup") v.targetSpeed = -36;
        else if (v.mode === "turn") {
          v.targetSpeed = 0;
          desiredAngVel = v.turnDir * 2.6;
        }

        v.speed += (v.targetSpeed - v.speed) * clamp(dt * 4.2, 0, 1);
        v.angle = wrapAngle(v.angle + desiredAngVel * dt);
        v.x += Math.cos(v.angle) * v.speed * dt;
        v.y += Math.sin(v.angle) * v.speed * 0.58 * dt;

        let vacBumped = false;
        if (v.x < VAC_BOUNDS.minX) {
          v.x = VAC_BOUNDS.minX;
          vacBumped = true;
        } else if (v.x > VAC_BOUNDS.maxX) {
          v.x = VAC_BOUNDS.maxX;
          vacBumped = true;
        }
        if (v.y < VAC_BOUNDS.minY) {
          v.y = VAC_BOUNDS.minY;
          vacBumped = true;
        } else if (v.y > VAC_BOUNDS.maxY) {
          v.y = VAC_BOUNDS.maxY;
          vacBumped = true;
        }
        for (const ob of STATIC_OBSTACLES) {
          const dx = v.x - ob.x;
          const dy = (v.y - ob.y) * 1.45;
          const dist = Math.hypot(dx, dy);
          const minDist = ob.r + 28;
          if (dist < minDist && dist > 0.001) {
            v.x += (dx * (minDist - dist)) / dist;
            v.y += (dy * (minDist - dist)) / (dist * 1.45);
            vacBumped = true;
          }
        }
        // Vacuum ↔ Umbrel cube
        {
          const dx = v.x - u.x;
          const dy = (v.y - u.y) * 1.4;
          const dist = Math.hypot(dx, dy);
          const minDist = 70;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            v.x += nx * (minDist - dist) * 0.8;
            v.y += ((dy / dist) * (minDist - dist) * 0.8) / 1.4;
            u.vx -= nx * 24;
            u.rockVel += nx * 40;
            u.ledFlash = 0.7;
            vacBumped = true;
          }
        }
        // Vacuum ↔ Chair
        {
          const dx = v.x - chairLiveX;
          const dy = (v.y - CHAIR_HOME.y) * 1.4;
          const dist = Math.hypot(dx, dy);
          if (dist < 64 && dist > 0.001) {
            fx.chairVx -= (dx / dist) * 20;
            vacBumped = true;
          }
        }
        // Vacuum ↔ WALL-E (mutual separation + 1.2s hop cooldown so WALL-E NEVER gets stuck!)
        {
          const dx = v.x - w.x;
          const dy = (v.y - (w.y + 44)) * 1.45;
          const dist = Math.hypot(dx, dy);
          const minDist = 76;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            v.x += nx * overlap * 0.55;
            v.y += (ny * overlap * 0.55) / 1.45;
            w.x -= nx * overlap * 0.45;
            w.y -= (ny * overlap * 0.45) / 1.45;
            // Tangential slide force curves WALL-E cleanly around the Vacuum
            w.vx += -ny * 46 * dt;
            w.vy += (nx * 32 * dt) / 1.45;
            if (bumpCooldownRef.current <= 0) {
              w.bounceVel = -36;
              bumpCooldownRef.current = 1.2;
            }
            vacBumped = true;
          }
        }
        if (vacBumped && v.mode !== "backup" && v.mode !== "turn") {
          v.mode = "backup";
          v.modeTimer = rand(0.32, 0.55);
        }
        v.brushAngle =
          (v.brushAngle + (Math.abs(v.speed) * 0.16 + (v.mode === "spiral" ? 7 : 0)) * dt) % (Math.PI * 2);

        // === 4. WALL-E — OPEN-WORLD LLM + MISTREEVOUS MOTOR EXECUTION ===
        w.modeTimer -= dt;
        w.pupilTimer -= dt;
        w.blinkTimer -= dt;
        if (w.armWaveTimer > 0) w.armWaveTimer = Math.max(0, w.armWaveTimer - dt);

        const ptr = pointerSvgRef.current;
        const cursorActive = ptr.active && now - ptr.lastMove < 4500;
        const cursorDist = cursorActive ? Math.hypot(ptr.x - w.x, ptr.y - w.y) : 999;
        const btRes = brain.update(
          dt,
          {
            umbrelDrift: Math.hypot(u.x - UMBREL_HOME.x, u.y - UMBREL_HOME.y),
            vacDistance: Math.hypot(v.x - w.x, v.y - w.y),
            cursorActive,
            cursorDist,
            cursorX: ptr.x,
            cursorY: ptr.y,
          },
          w.modeTimer <= 0
        );
        if (btRes.changed) applyPlan(w, u, btRes.plan);

        const plan = w.plan;
        // Resolve live target coordinates for ANY world object (including moving vacuum/umbrel/chair/raw coords!)
        let anchorX = w.x;
        let anchorY = w.y;
        let lookX = w.x;
        let lookY = w.y - 40;

        if (plan.target === "coords") {
          anchorX = clamp(plan.x ?? 800, WALLE_BOUNDS.minX, WALLE_BOUNDS.maxX);
          anchorY = clamp(plan.y ?? 730, WALLE_BOUNDS.minY, WALLE_BOUNDS.maxY);
          lookX = anchorX;
          lookY = anchorY - 40;
        } else if (plan.target === "umbrel") {
          anchorX = u.x + w.playSide * 76;
          anchorY = u.y - 34;
          lookX = u.x;
          lookY = u.y - 48;
        } else if (plan.target === "vacuum") {
          anchorX = clamp(v.x - Math.cos(v.angle) * 78, WALLE_BOUNDS.minX, WALLE_BOUNDS.maxX);
          anchorY = clamp(v.y - 36, WALLE_BOUNDS.minY, WALLE_BOUNDS.maxY);
          lookX = v.x;
          lookY = v.y;
        } else if (plan.target === "chair") {
          anchorX = chairLiveX + w.playSide * 66;
          anchorY = CHAIR_HOME.y - (plan.action === "hideBehind" ? 44 : 18);
          lookX = chairLiveX;
          lookY = CHAIR_HOME.y - 60;
        } else {
          const anchor = WORLD_ANCHORS[plan.target];
          anchorX = anchor.standX;
          anchorY = anchor.standY;
          lookX = anchor.lookX;
          lookY = anchor.lookY;
        }

        // Orbit smoothly when action === "circle"
        if (plan.action === "circle") {
          w.playPhase += dt * 1.9;
          anchorX = clamp(lookX + Math.cos(w.playPhase) * 90, WALLE_BOUNDS.minX, WALLE_BOUNDS.maxX);
          anchorY = clamp(Math.max(635, anchorY) + Math.sin(w.playPhase) * 34, WALLE_BOUNDS.minY, WALLE_BOUNDS.maxY);
        }

        const dx = anchorX - w.x;
        const dy = anchorY - w.y;
        const dist = Math.hypot(dx, dy);

        let ax = 0;
        let ay = 0;
        let customLeftArm: number | null = null;
        let customRightArm: number | null = null;
        let spinTarget = 0;
        let crouchTarget = 0;

        if (plan.action === "nap") {
          if (dist > 34) {
            ax = ((dx / dist) * 44 - w.vx) * 2.4;
            ay = ((dy / dist) * 34 - w.vy) * 2.4;
          } else {
            ax = -w.vx * 6.0;
            ay = -w.vy * 6.0;
            customLeftArm = 30;
            customRightArm = -30;
          }
        } else if (plan.action === "tidy" && plan.target === "umbrel") {
          const toHomeX = UMBREL_HOME.x - u.x;
          const toHomeY = UMBREL_HOME.y - u.y;
          const homeDist = Math.hypot(toHomeX, toHomeY);
          if (homeDist < 28) {
            w.armWaveTimer = 1.6;
            ax = -w.vx * 5;
            ay = -w.vy * 5;
          } else {
            const hx = toHomeX / homeDist;
            const hy = toHomeY / homeDist;
            const bdx = u.x - hx * 78 - w.x;
            const bdy = u.y - hy * 30 - 34 - w.y;
            const bdist = Math.hypot(bdx, bdy);
            if (bdist > 28) {
              ax = ((bdx / bdist) * 80 - w.vx) * 2.9;
              ay = ((bdy / bdist) * 62 - w.vy) * 2.9;
            } else {
              u.vx += hx * 68 * dt;
              u.vy += hy * 44 * dt;
              u.rockVel += hx * 18 * dt;
              ax = (bdx * 4 - w.vx) * 2.6;
              ay = (bdy * 4 - w.vy) * 2.6;
              customLeftArm = hx > 0 ? -36 : -66;
              customRightArm = hx > 0 ? 66 : 36;
            }
          }
        } else if (dist > 26 && plan.action !== "dance" && plan.action !== "spin") {
          const desiredSpd = dist < 90 ? w.maxSpeed * (dist / 90) : w.maxSpeed;
          ax = ((dx / dist) * desiredSpd - w.vx) * 2.8;
          ay = ((dy / dist) * desiredSpd * 0.72 - w.vy) * 2.8;
        } else {
          // Arrived at target (or dancing/spinning in place!) — EXECUTE INTERACTION!
          w.playPhase += dt;
          ax = -w.vx * 4.8;
          ay = -w.vy * 4.8;

          const pushDir = lookX >= w.x ? 1 : -1;

          if (!w.interactedThisPlan && dist <= 40) {
            w.interactedThisPlan = true;
            stimulateProp(plan.target, pushDir, plan.action);
          }

          if (plan.action === "push" || plan.action === "pull") {
            const pDir = plan.action === "pull" ? -pushDir : pushDir;
            if (plan.target === "umbrel") {
              u.vx += pDir * (64 + Math.sin(now * 0.008) * 14) * dt;
              u.rockVel += pDir * 24 * dt;
              u.ledFlash = Math.max(u.ledFlash, 0.45);
              w.tiltVel += pDir * 36 * dt;
              if ((pDir > 0 && u.x > UMBREL_BOUNDS.maxX - 45) || (pDir < 0 && u.x < UMBREL_BOUNDS.minX + 45)) {
                w.playSide *= -1;
              }
            } else if (plan.target === "chair") {
              fx.chairVx += pDir * 110 * dt;
              fx.chairTiltV += pDir * 52 * dt;
            } else if (Math.sin(w.playPhase * 4.5) > 0.85) {
              stimulateProp(plan.target, pDir, plan.action);
            }
            customLeftArm = pDir > 0 ? -36 : -68;
            customRightArm = pDir > 0 ? 68 : 36;
          } else if (plan.action === "lift" && plan.target === "umbrel") {
            if (w.playPhase < 1.55) {
              u.heldByWalle = true;
              const targetLift = -30 - Math.sin(w.playPhase * 4.2) * 3;
              u.liftVel = (targetLift - u.liftY) * 14;
              u.liftY += u.liftVel * dt;
              u.rockAngle += (w.playSide * 9 - u.rockAngle) * clamp(dt * 8, 0, 1);
              u.ledFlash = 0.85;
              customLeftArm = -64;
              customRightArm = 64;
            }
          } else if (plan.action === "dance") {
            w.bounceVel += Math.sin(now * 0.012) > 0.92 && Math.abs(w.bounceY) < 4 ? -48 : 0;
            w.tiltVel += Math.sin(now * 0.009) * 160 * dt;
            customLeftArm = -58 + Math.sin(now * 0.014) * 34;
            customRightArm = 58 + Math.cos(now * 0.014) * 34;
          } else if (plan.action === "spin" || plan.spin) {
            spinTarget = Math.sin(w.playPhase * 4.2) * 1;
          } else if (plan.action === "hop") {
            if (Math.sin(w.playPhase * 5.2) > 0.88 && Math.abs(w.bounceY) < 3) w.bounceVel = -66;
          } else if (plan.action === "crouch" || plan.action === "hideBehind") {
            crouchTarget = 9;
            customLeftArm = 26;
            customRightArm = -26;
          } else if (plan.action === "bow") {
            w.tiltVel += 40 * Math.sin(clamp(w.playPhase, 0, 1.4)) * dt;
            w.neckTarget = 8;
          } else if (plan.action === "tap" || plan.action === "boop" || plan.action === "poke" || plan.action === "toggleLamp") {
            const reach = -82 + Math.sin(w.playPhase * 7) * 18;
            if (pushDir > 0) customRightArm = -reach;
            else customLeftArm = reach;
            if (Math.floor(w.playPhase * 1.4) !== Math.floor((w.playPhase - dt) * 1.4)) {
              stimulateProp(plan.target, pushDir, plan.action);
            }
          } else if (plan.action === "wave") {
            customLeftArm = -46 + Math.sin(now * 0.016) * 22;
            customRightArm = 46 - Math.sin(now * 0.016) * 22;
          }
        }

        // Expressive arm pose overrides when not actively pushing/lifting
        if (customLeftArm === null && customRightArm === null) {
          if (plan.arms === "cheer") {
            customLeftArm = -78 + Math.sin(now * 0.014) * 14;
            customRightArm = 78 - Math.sin(now * 0.014) * 14;
          } else if (plan.arms === "shrug") {
            customLeftArm = -26;
            customRightArm = 26;
          } else if (plan.arms === "tuck") {
            customLeftArm = 28;
            customRightArm = -28;
          }
        }

        // Gravity & bounce for lifted Umbrel cube
        if (!u.heldByWalle && (u.liftY < 0 || u.liftVel !== 0)) {
          u.liftVel += 380 * dt;
          u.liftY += u.liftVel * dt;
          if (u.liftY >= 0) {
            u.liftY = 0;
            if (Math.abs(u.liftVel) > 55) {
              u.liftVel = -u.liftVel * 0.34;
              u.rockVel += rand(-60, 60);
              u.ledFlash = 0.7;
            } else {
              u.liftVel = 0;
            }
          }
        }

        // Tangential avoidance steering around Robot Vacuum & static desk legs
        if (plan.target !== "vacuum") {
          const vdx = w.x - v.x;
          const vdy = (w.y + 42 - v.y) * 1.4;
          const vdist = Math.hypot(vdx, vdy);
          if (vdist < 115 && vdist > 0.001) {
            const nx = vdx / vdist;
            const ny = vdy / vdist;
            const push = ((115 - vdist) / 115) * 180;
            ax += (nx - ny * 0.85) * push;
            ay += ((ny + nx * 0.85) * push) / 1.4;
          }
        }
        for (const ob of STATIC_OBSTACLES) {
          const odx = w.x - ob.x;
          const ody = (w.y + 42 - ob.y) * 1.4;
          const odist = Math.hypot(odx, ody);
          if (odist < ob.r + 48 && odist > 0.001) {
            const nx = odx / odist;
            const ny = ody / odist;
            const push = ((ob.r + 48 - odist) / (ob.r + 48)) * 165;
            ax += (nx - ny * 0.6) * push;
            ay += ((ny + nx * 0.6) * push) / 1.4;
          }
        }

        // Unstuck watchdog: if WALL-E wants to move and moved < 6px over 1.4s, sidestep!
        if (dist > 45 && plan.action !== "nap" && plan.action !== "dance" && plan.action !== "spin") {
          stuckCheckRef.current.timer += dt;
          if (stuckCheckRef.current.timer >= 1.4) {
            const moved = Math.hypot(w.x - stuckCheckRef.current.x, w.y - stuckCheckRef.current.y);
            if (moved < 6) {
              const side = rand(0, 1) > 0.5 ? 1 : -1;
              w.vx += side * 62;
              w.vy += (w.y > 730 ? -1 : 1) * 42;
            }
            stuckCheckRef.current = { x: w.x, y: w.y, timer: 0 };
          }
        } else {
          stuckCheckRef.current = { x: w.x, y: w.y, timer: 0 };
        }

        const prevVx = w.vx;
        w.vx += ax * dt;
        w.vy += ay * dt;
        w.x = clamp(w.x + w.vx * dt, WALLE_BOUNDS.minX, WALLE_BOUNDS.maxX);
        w.y = clamp(w.y + w.vy * dt, WALLE_BOUNDS.minY, WALLE_BOUNDS.maxY);

        const wSpeed = Math.hypot(w.vx, w.vy);
        w.treadOffset = (((w.treadOffset + (w.vx >= 0 ? wSpeed : -wSpeed) * dt * 0.58) % 10) + 10) % 10;

        // Smooth 2.5D yaw turn (supports spin too!)
        if (plan.action === "spin" || plan.spin) {
          w.facing = spinTarget;
        } else if (plan.action === "nap") {
          w.facing = 0;
        } else if (dist > 32) {
          w.facing = clamp(w.vx / 40, -1, 1);
        } else {
          w.facing = clamp((lookX - w.x) / 110, -1, 1);
        }
        w.facingScale += (w.facing - w.facingScale) * clamp(dt * 5.2, 0, 1);
        const turn = w.facingScale;

        // Springs: chassis tilt, bounce, crouch, neck, eyes, blink
        const accelX = (w.vx - prevVx) / Math.max(dt, 0.008);
        const targetTilt = clamp(w.vx * 0.09 + accelX * 0.015, -14, 14);
        w.tiltVel = (w.tiltVel + (targetTilt - w.tilt) * 44 * dt) * Math.exp(-6.2 * dt);
        w.tilt += w.tiltVel * dt;

        w.bounceVel = (w.bounceVel - w.bounceY * 92 * dt) * Math.exp(-7.5 * dt);
        w.bounceY += w.bounceVel * dt;
        w.crouchY += (crouchTarget - w.crouchY) * clamp(dt * 6, 0, 1);
        w.rumblePhase += wSpeed * dt * 0.34;
        const rumble = wSpeed > 4 ? Math.sin(w.rumblePhase) * 0.85 : plan.action === "nap" ? Math.sin(now * 0.0022) * 1.4 : 0;

        w.neckLift += (w.neckTarget - w.neckLift) * clamp(dt * 4.8, 0, 1);
        w.eyeTilt += (w.eyeTiltTarget - w.eyeTilt) * clamp(dt * 5.0, 0, 1);

        if (w.pupilTimer <= 0) {
          if (cursorActive && cursorDist < 340 && plan.action !== "nap") {
            w.pupilTargetX = clamp((ptr.x - w.x) * 0.014, -2.6, 2.6);
            w.pupilTargetY = clamp((ptr.y - w.y) * 0.014, -2.4, 2.0);
          } else {
            w.pupilTargetX = clamp((lookX - w.x) * 0.012, -2.6, 2.6);
            w.pupilTargetY = clamp((lookY - w.y) * 0.012, -2.6, 1.8);
          }
          w.pupilTimer = rand(0.8, 2.0);
        }
        w.pupilX += (w.pupilTargetX - w.pupilX) * clamp(dt * 7.0, 0, 1);
        w.pupilY += (w.pupilTargetY - w.pupilY) * clamp(dt * 7.0, 0, 1);

        if (w.blinkTimer <= 0) {
          w.blinkProgress += dt * 7.5;
          if (w.blinkProgress >= Math.PI) {
            w.blinkProgress = 0;
            w.blinkTimer = rand(0, 1) < 0.2 ? 0.14 : rand(2.5, 5.8);
          }
        }
        const lidL = plan.action === "nap" ? 14.2 : w.blinkProgress > 0 ? Math.sin(w.blinkProgress) * 14.5 : 0;
        const lidR = plan.eyes === "wink" ? 13.5 : lidL;

        const walkSwing = wSpeed > 5 ? Math.sin(w.rumblePhase * 0.45) * 9 : 0;
        const targetArmL = customLeftArm !== null ? customLeftArm : w.armWaveTimer > 0 ? -46 + Math.sin(now * 0.016) * 20 : 6 + walkSwing;
        const targetArmR = customRightArm !== null ? customRightArm : w.armWaveTimer > 0 ? 46 - Math.sin(now * 0.016) * 20 : -6 - walkSwing;
        w.leftArmAngle += (targetArmL - w.leftArmAngle) * clamp(dt * 8.5, 0, 1);
        w.rightArmAngle += (targetArmR - w.rightArmAngle) * clamp(dt * 8.5, 0, 1);
        w.batteryPulse = plan.action === "nap" ? 0.25 + (Math.sin(now * 0.004) * 0.5 + 0.5) * 0.45 : 0.75 + Math.sin(now * 0.0028) * 0.24;

        // === 5. DIRECT SVG DOM UPDATES FOR ALL PROPS + DROIDS ===
        if (worldRefs.plant.current) worldRefs.plant.current.setAttribute("transform", `rotate(${fx.plantTilt.toFixed(2)}, 130, 560)`);
        if (worldRefs.bookshelf.current) worldRefs.bookshelf.current.setAttribute("transform", `rotate(${fx.bookshelfTilt.toFixed(2)}, 245, 626)`);
        if (worldRefs.tooldesk.current) worldRefs.tooldesk.current.setAttribute("opacity", fx.tooldeskPulse > 0 ? (0.88 + Math.sin(now * 0.03) * 0.12).toFixed(2) : "1");
        if (worldRefs.lamp.current) worldRefs.lamp.current.setAttribute("transform", `rotate(${fx.lampTilt.toFixed(2)}, 634, 502)`);
        if (worldRefs.monitor.current) worldRefs.monitor.current.setAttribute("transform", fx.monitorPulse > 0 ? `translate(0, ${(-Math.sin(fx.monitorPulse * Math.PI) * 3).toFixed(2)})` : "");
        if (worldRefs.tablet.current) worldRefs.tablet.current.setAttribute("transform", `rotate(${fx.tabletTilt.toFixed(2)}, 1055, 496)`);
        if (worldRefs.tweets.current) worldRefs.tweets.current.setAttribute("transform", `rotate(${fx.tweetsTilt.toFixed(2)}, 630, 518)`);
        if (worldRefs.contact.current) worldRefs.contact.current.setAttribute("transform", `rotate(${fx.contactTilt.toFixed(2)}, 1110, 520)`);
        if (worldRefs.telescope.current) worldRefs.telescope.current.setAttribute("transform", `rotate(${fx.telescopeTilt.toFixed(2)}, 1228, 424)`);
        if (worldRefs.credenza.current) worldRefs.credenza.current.setAttribute("transform", `translate(${fx.credenzaX.toFixed(2)}, 0)`);
        if (worldRefs.chair.current) worldRefs.chair.current.setAttribute("transform", `translate(${fx.chairX.toFixed(2)}, 0) rotate(${fx.chairTilt.toFixed(2)}, 860, 720)`);

        const vacScale = 0.92 + ((v.y - VAC_BOUNDS.minY) / (VAC_BOUNDS.maxY - VAC_BOUNDS.minY)) * 0.38;
        const wScale = 1.08 + ((w.y - WALLE_BOUNDS.minY) / (WALLE_BOUNDS.maxY - WALLE_BOUNDS.minY)) * 0.44;
        const uScale = 0.94 + ((u.y - UMBREL_BOUNDS.minY) / (UMBREL_BOUNDS.maxY - UMBREL_BOUNDS.minY)) * 0.16;

        if (umbrelGroupRef.current) umbrelGroupRef.current.setAttribute("transform", `translate(${u.x.toFixed(1)}, ${u.y.toFixed(1)}) scale(${uScale.toFixed(3)})`);
        if (umbrelBodyRef.current) umbrelBodyRef.current.setAttribute("transform", `translate(0, ${u.liftY.toFixed(1)}) rotate(${u.rockAngle.toFixed(2)}, 0, 0)`);
        if (umbrelShadowRef.current) {
          const lf = clamp(1 + u.liftY / 85, 0.55, 1);
          umbrelShadowRef.current.setAttribute("rx", (52 * lf).toFixed(1));
          umbrelShadowRef.current.setAttribute("ry", (12 * lf).toFixed(1));
          umbrelShadowRef.current.setAttribute("opacity", (0.62 * lf).toFixed(2));
        }
        if (umbrelLedRef.current) {
          umbrelLedRef.current.setAttribute("r", (4.2 + u.ledFlash * 2.2).toFixed(2));
          umbrelLedRef.current.setAttribute("opacity", clamp(0.72 + Math.sin(now * 0.005) * 0.2 + u.ledFlash * 0.6, 0.5, 1).toFixed(2));
        }

        if (vacGroupRef.current) vacGroupRef.current.setAttribute("transform", `translate(${v.x.toFixed(1)}, ${v.y.toFixed(1)}) scale(${vacScale.toFixed(3)})`);
        if (vacDirRef.current) vacDirRef.current.setAttribute("transform", `scale(1, 0.36) rotate(${((v.angle * 180) / Math.PI).toFixed(1)})`);
        if (vacBrushRef.current) vacBrushRef.current.setAttribute("transform", `translate(18, 4) scale(1, 0.45) rotate(${((v.brushAngle * 180) / Math.PI).toFixed(1)})`);

        if (walleGroupRef.current) walleGroupRef.current.setAttribute("transform", `translate(${w.x.toFixed(1)}, ${(w.y + w.bounceY + w.crouchY + rumble).toFixed(1)}) scale(${wScale.toFixed(3)})`);
        if (walleBodyRef.current) walleBodyRef.current.setAttribute("transform", `rotate(${w.tilt.toFixed(2)}, 0, 34) scale(${(1 - Math.abs(turn) * 0.05).toFixed(3)}, 1)`);

        const sideR = Math.max(0, -turn * 10.5);
        const sideL = Math.max(0, turn * 10.5);
        if (walleCubeSideRRef.current) {
          walleCubeSideRRef.current.setAttribute("points", `19,-4 ${(19 + sideR).toFixed(2)},-9 ${(19 + sideR).toFixed(2)},27 19,32`);
          walleCubeSideRRef.current.setAttribute("opacity", sideR > 0.5 ? "1" : "0");
        }
        if (walleCubeSideLRef.current) {
          walleCubeSideLRef.current.setAttribute("points", `-19,-4 ${(-19 - sideL).toFixed(2)},-9 ${(-19 - sideL).toFixed(2)},27 -19,32`);
          walleCubeSideLRef.current.setAttribute("opacity", sideL > 0.5 ? "1" : "0");
        }
        if (walleCubeTopRef.current) walleCubeTopRef.current.setAttribute("points", `-19,-4 ${(-19 - sideL).toFixed(2)},-9 ${(19 + sideR).toFixed(2)},-9 19,-4`);
        if (walleFaceDetailsRef.current) walleFaceDetailsRef.current.setAttribute("transform", `translate(${(turn * 6.8).toFixed(2)}, 0) scale(${(1 - Math.abs(turn) * 0.14).toFixed(3)}, 1)`);
        if (walleTreadLGroupRef.current) walleTreadLGroupRef.current.setAttribute("transform", `translate(${(turn * 4.2).toFixed(2)}, ${(-turn * 2.2).toFixed(2)}) scale(${(1 + turn * 0.05).toFixed(3)}, ${(1 - turn * 0.03).toFixed(3)})`);
        if (walleTreadRGroupRef.current) walleTreadRGroupRef.current.setAttribute("transform", `translate(${(turn * 4.2).toFixed(2)}, ${(turn * 2.2).toFixed(2)}) scale(${(1 - turn * 0.05).toFixed(3)}, ${(1 + turn * 0.03).toFixed(3)})`);
        if (walleArmLWrapRef.current) walleArmLWrapRef.current.setAttribute("transform", `translate(${(turn * 5.2).toFixed(2)}, ${(-turn * 1.4).toFixed(2)})`);
        if (walleArmRWrapRef.current) walleArmRWrapRef.current.setAttribute("transform", `translate(${(turn * 5.2).toFixed(2)}, ${(turn * 1.4).toFixed(2)})`);
        if (walleNeckRef.current) walleNeckRef.current.setAttribute("transform", `translate(${(turn * 3.8).toFixed(2)}, ${w.neckLift.toFixed(2)})`);
        if (walleHeadRef.current) walleHeadRef.current.setAttribute("transform", `translate(${(turn * 6.4 + w.pupilX * 0.85).toFixed(2)}, 0) scale(${(1 - Math.abs(turn) * 0.12).toFixed(3)}, 1)`);
        if (walleLeftEyeRef.current) walleLeftEyeRef.current.setAttribute("transform", `rotate(${(-w.eyeTilt + turn * 2.5).toFixed(2)}, -10, -24) scale(${(1 + turn * 0.08).toFixed(3)}, 1)`);
        if (walleRightEyeRef.current) walleRightEyeRef.current.setAttribute("transform", `rotate(${(w.eyeTilt + turn * 2.5).toFixed(2)}, 10, -24) scale(${(1 - turn * 0.08).toFixed(3)}, 1)`);
        if (walleLeftPupilRef.current) {
          walleLeftPupilRef.current.setAttribute("cx", (-9.5 + w.pupilX).toFixed(2));
          walleLeftPupilRef.current.setAttribute("cy", (-24 + w.pupilY).toFixed(2));
        }
        if (walleRightPupilRef.current) {
          walleRightPupilRef.current.setAttribute("cx", (9.5 + w.pupilX).toFixed(2));
          walleRightPupilRef.current.setAttribute("cy", (-24 + w.pupilY).toFixed(2));
        }
        if (walleLeftLidRef.current) walleLeftLidRef.current.setAttribute("height", lidL.toFixed(2));
        if (walleRightLidRef.current) walleRightLidRef.current.setAttribute("height", lidR.toFixed(2));
        if (walleLeftArmRef.current) walleLeftArmRef.current.setAttribute("transform", `rotate(${w.leftArmAngle.toFixed(2)}, -20, 6)`);
        if (walleRightArmRef.current) walleRightArmRef.current.setAttribute("transform", `rotate(${w.rightArmAngle.toFixed(2)}, 20, 6)`);
        if (walleTreadLRef.current) walleTreadLRef.current.setAttribute("stroke-dashoffset", w.treadOffset.toFixed(2));
        if (walleTreadRRef.current) walleTreadRRef.current.setAttribute("stroke-dashoffset", w.treadOffset.toFixed(2));
        if (walleBatteryBarRef.current) walleBatteryBarRef.current.setAttribute("opacity", w.batteryPulse.toFixed(2));
        // Position screen-projected auto-wrapping HTML speech bubble + hover "Chat with me" pill
        if (walleGroupRef.current?.ownerSVGElement) {
          const svg = walleGroupRef.current.ownerSVGElement;
          const rect = svg.getBoundingClientRect();
          const scale = Math.max(rect.width / 1600, rect.height / 900);
          const offsetX = (rect.width - 1600 * scale) / 2;
          const offsetY = (rect.height - 900 * scale) / 2;
          const headSvgY = w.y + w.bounceY + w.crouchY - 46 * wScale;
          const footSvgY = w.y + w.bounceY + w.crouchY + 48 * wScale;
          const px = clamp(rect.left + offsetX + w.x * scale, 125, window.innerWidth - 125);
          const py = clamp(rect.top + offsetY + headSvgY * scale, 76, window.innerHeight - 80);
          const botY = clamp(rect.top + offsetY + footSvgY * scale, 120, window.innerHeight - 54);
          if (bubbleRef.current) {
            bubbleRef.current.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
          }
          if (chatAnchorRef.current) {
            chatAnchorRef.current.style.transform = `translate(${px.toFixed(1)}px, ${botY.toFixed(1)}px) translate(-50%, 6px)`;
          }
        }

        // 2.5D Painter's Algorithm sorting
        const container = vacGroupRef.current?.parentElement;
        if (container && vacGroupRef.current && walleGroupRef.current && umbrelGroupRef.current) {
          vacGroupRef.current.setAttribute("data-depth-y", v.y.toFixed(1));
          umbrelGroupRef.current.setAttribute("data-depth-y", u.y.toFixed(1));
          walleGroupRef.current.setAttribute("data-depth-y", (w.y + 42 * wScale).toFixed(1));
          const children = Array.from(container.children) as SVGGElement[];
          const sorted = [...children].sort(
            (a, b) => Number(a.getAttribute("data-depth-y") || 0) - Number(b.getAttribute("data-depth-y") || 0)
          );
          const orderKey = sorted.map((el) => el.getAttribute("aria-label") || el.getAttribute("data-depth-y") || "").join("|");
          if (orderKey !== lastOrderKey) {
            lastOrderKey = orderKey;
            for (const el of sorted) container.appendChild(el);
          }
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(walleBubbleTimer.current);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pokeVac = () => {
      const v = vacPhys.current;
      v.mode = "turn";
      v.turnDir = rand(0, 1) > 0.5 ? 1 : -1;
      v.modeTimer = rand(0.5, 0.9);
    };

    const pokeWalle = (clientY?: number) => {
      const w = wallePhys.current;
      const res = brainRef.current?.onTouch();
      // Detect exact body zone touched!
      let touchZone: "head" | "body" | "treads" = "body";
      const svg = walleGroupRef.current?.ownerSVGElement;
      if (clientY !== undefined && svg) {
        const rect = svg.getBoundingClientRect();
        const scale = Math.max(rect.width / 1600, rect.height / 900);
        const offsetY = (rect.height - 900 * scale) / 2;
        const clickSvgY = (clientY - rect.top - offsetY) / scale;
        const relY = clickSvgY - w.y;
        if (relY < -10) touchZone = "head";
        else if (relY > 24) touchZone = "treads";
      }

      // Immediate tactile physical feedback EVERY click!
      w.bounceVel = res?.overPoked ? -30 : -72;
      w.tiltVel += (rand(0, 1) > 0.5 ? 1 : -1) * 28;
      w.armWaveTimer = res?.overPoked ? 0 : 2.0;
      w.eyeTiltTarget = res?.overPoked ? -14 : 11;
      w.neckTarget = res?.overPoked ? 8 : -7;
      w.blinkTimer = 0.04;

      // Always send touch event immediately (server preempts stale autonomy!)
      triggerServerAct("clicked", undefined, {
        touchZone,
        touchStreak: res?.streak ?? 1,
      });
    };

    const handleServerKeyDown = (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onOpenServer();
      }
    };

    const isTron = theme === "tron";
    const vacRing = isTron ? "#00f0ff" : "#d8b36a";
    const vacRim = isTron ? "#9ff8ff" : "#fff0c4";
    const vacBody = isTron ? "#061b2a" : "#1b1713";
    const vacSide = isTron ? "#020b12" : "#0b0908";
    const vacLed = isTron ? "#ff6a00" : "#5cc4ab";
    const walleOutline = isTron ? "#00f0ff" : "#5c3e10";
    const walleRim = isTron ? "#9ff8ff" : "#ffe69e";
    const cubeFront = isTron ? "#041220" : "#171d26";
    const cubeSide = isTron ? "#01060c" : "#090c11";
    const cubeTop = isTron ? "#08293d" : "#27303d";
    const cubeRim = isTron ? "#00f0ff" : "#d8b36a";
    const cubeLed = isTron ? "#00f0ff" : "#5cc4ab";

    return (
      <>
        {/* === MOVABLE 3D UMBREL SERVER CUBE === */}
        <g
          ref={umbrelGroupRef}
          data-depth-y={umbrelPhys.current.y.toFixed(1)}
          role="button"
          tabIndex={0}
          aria-label="Umbrel Server Cube — Self-Hosted Stack Specs"
          className="room-hotspot cursor-pointer outline-none"
          onClick={onOpenServer}
          onMouseEnter={() => onHoverServer(true)}
          onMouseLeave={() => onHoverServer(false)}
          onFocus={() => onHoverServer(true)}
          onBlur={() => onHoverServer(false)}
          onKeyDown={handleServerKeyDown}
          transform={`translate(${umbrelPhys.current.x.toFixed(1)}, ${umbrelPhys.current.y.toFixed(1)})`}
        >
          <ellipse ref={umbrelShadowRef} cx="2" cy="4" rx="52" ry="12" fill="rgba(0,0,0,0.62)" />
          <g ref={umbrelBodyRef}>
            <polygon points="40,-84 56,-92 56,-8 40,0" fill={cubeSide} stroke={isTron ? "#0a5766" : "#6e5426"} strokeWidth="1.2" />
            <polygon points="-40,-84 -24,-92 56,-92 40,-84" fill={cubeTop} stroke={cubeRim} strokeWidth="1.3" />
            <line x1="-18" y1="-88" x2="36" y2="-88" stroke={cubeRim} strokeWidth="0.9" opacity="0.45" />
            <rect x="-40" y="-84" width="80" height="84" rx="4" fill={cubeFront} stroke={cubeRim} strokeWidth="2" />
            <polygon points="-40,-20 40,-68 40,0 -40,0" fill="rgba(0,0,0,0.34)" pointerEvents="none" />
            <line x1="-38" y1="-83" x2="38" y2="-83" stroke={isTron ? "#a8fbff" : "#fff0c4"} strokeWidth="1.4" opacity="0.85" />
            <line x1="-28" y1="-64" x2="28" y2="-64" stroke={isTron ? "#0d6b7d" : "#6e5426"} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="-28" y1="-50" x2="28" y2="-50" stroke={isTron ? "#0d6b7d" : "#6e5426"} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="-28" y1="-36" x2="28" y2="-36" stroke={isTron ? "#0d6b7d" : "#6e5426"} strokeWidth="2.4" strokeLinecap="round" />
            <text x="-28" y="-12" fill={isTron ? "#9ff8ff" : "#f2d692"} fontSize="9.2" fontWeight="700" fontFamily="monospace" letterSpacing="0.8">
              UMBREL
            </text>
            <circle ref={umbrelLedRef} cx="24" cy="-15" r="4.4" fill={cubeLed} />
          </g>
        </g>

        {/* === LARGER 3D CEL-SHADED ROBOT VACUUM === */}
        <g
          ref={vacGroupRef}
          data-depth-y={vacPhys.current.y.toFixed(1)}
          role="button"
          tabIndex={0}
          aria-label="Robot vacuum droid"
          onClick={pokeVac}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              pokeVac();
            }
          }}
          className="cursor-pointer outline-none"
          transform={`translate(${vacPhys.current.x.toFixed(1)}, ${vacPhys.current.y.toFixed(1)})`}
        >
          <ellipse cx="2" cy="10" rx="34" ry="11.5" fill="rgba(0,0,0,0.58)" />
          <ellipse cx="0" cy="4" rx="36" ry="12.5" fill="none" stroke={vacRing} strokeWidth="1.2" opacity="0.35" />
          <g ref={vacBrushRef}>
            <line x1="-11" y1="0" x2="11" y2="0" stroke={vacRing} strokeWidth="1.4" opacity="0.78" />
            <line x1="0" y1="-11" x2="0" y2="11" stroke={vacRing} strokeWidth="1.4" opacity="0.78" />
          </g>
          <path d="M-29,-2 L-29,4 A29,10 0 0 0 29,4 L29,-2 Z" fill={vacSide} stroke={vacRing} strokeWidth="1.3" />
          <ellipse cx="0" cy="-2" rx="29" ry="9.5" fill={vacBody} stroke={vacRing} strokeWidth="1.5" />
          <path d="M-29,-2 A29,9.5 0 0 0 29,-2 A24,6 0 0 1 -29,-2 Z" fill="rgba(0,0,0,0.34)" pointerEvents="none" />
          <path d="M-22,-7 A26,8.5 0 0 1 18,-8" fill="none" stroke={vacRim} strokeWidth="1.2" opacity="0.78" />
          <g ref={vacDirRef}>
            <polygon points="22,-8 62,-24 62,24 22,8" fill={vacRing} opacity="0.16" pointerEvents="none" />
            <path d="M18,-18 A26,26 0 0 1 18,18" fill="none" stroke={vacLed} strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <ellipse cx="-4" cy="-6" rx="7.5" ry="3.4" fill="#0d131a" stroke={vacRing} strokeWidth="1.1" />
          <circle cx="9" cy="-2" r="2.6" fill={vacLed} />
        </g>

        {/* === LARGER 3D CEL-SHADED WALL-E === */}
        <g
          ref={walleGroupRef}
          data-depth-y={(wallePhys.current.y + 48).toFixed(1)}
          role="button"
          tabIndex={0}
          aria-label="WALL-E robot"
          onClick={(e) => pokeWalle(e.clientY)}
          onMouseEnter={() => onHoverWalle?.(true)}
          onMouseLeave={() => onHoverWalle?.(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              pokeWalle();
            }
          }}
          className="cursor-pointer outline-none"
          transform={`translate(${wallePhys.current.x.toFixed(1)}, ${wallePhys.current.y.toFixed(1)})`}
        >
          <ellipse cx="2" cy="42" rx="38" ry="11" fill="rgba(0,0,0,0.62)" />
          <g ref={walleBodyRef}>
            <g ref={walleTreadLGroupRef}>
              <path d="M-31,40 L-16,40 L-18,15 Q-22,10 -27,17 Z" fill="#181b21" stroke={isTron ? "#0a5766" : "#3f434e"} strokeWidth="1.3" />
              <g ref={walleTreadLRef}>
                <path d="M-30,39 L-17,39 L-19,16 Q-22,13 -26,18 Z" fill="none" stroke="#858e9e" strokeWidth="2.6" strokeDasharray="4 6" strokeLinecap="round" />
              </g>
              <circle cx="-26" cy="35" r="3.2" fill="#4b5563" stroke="#111827" strokeWidth="0.9" />
              <circle cx="-20" cy="35" r="2.4" fill="#4b5563" />
              <circle cx="-22.5" cy="21" r="2.8" fill="#6b7280" />
            </g>
            <g ref={walleTreadRGroupRef}>
              <path d="M16,40 L31,40 L27,17 Q22,10 18,15 Z" fill="#181b21" stroke={isTron ? "#0a5766" : "#3f434e"} strokeWidth="1.3" />
              <g ref={walleTreadRRef}>
                <path d="M17,39 L30,39 L26,18 Q22,13 19,16 Z" fill="none" stroke="#858e9e" strokeWidth="2.6" strokeDasharray="4 6" strokeLinecap="round" />
              </g>
              <circle cx="26" cy="35" r="3.2" fill="#4b5563" stroke="#111827" strokeWidth="0.9" />
              <circle cx="20" cy="35" r="2.4" fill="#4b5563" />
              <circle cx="22.5" cy="21" r="2.8" fill="#6b7280" />
            </g>

            <polygon ref={walleCubeSideRRef} points="19,-4 23,-9 23,27 19,32" fill="#855814" stroke={walleOutline} strokeWidth="1.1" opacity="0" />
            <polygon ref={walleCubeSideLRef} points="-19,-4 -23,-9 -23,27 -19,32" fill="#855814" stroke={walleOutline} strokeWidth="1.1" opacity="0" />
            <polygon ref={walleCubeTopRef} points="-19,-4 -19,-9 19,-9 19,-4" fill="#c79129" stroke={walleOutline} strokeWidth="1.1" />

            <rect x="-19" y="-4" width="38" height="36" rx="2.5" fill="#e5a62a" stroke={walleOutline} strokeWidth="1.5" />
            <polygon points="-19,14 19,-2 19,32 -19,32" fill="rgba(54,32,4,0.34)" pointerEvents="none" />
            <rect x="-19" y="-4" width="38" height="10" rx="2" fill="#9a7228" opacity="0.65" />
            <line x1="-18" y1="-3" x2="18" y2="-3" stroke={walleRim} strokeWidth="1.3" opacity="0.92" />

            <g ref={walleArmLWrapRef}>
              <g ref={walleLeftArmRef}>
                <rect x="-29" y="2" width="11" height="7" rx="2" fill="#7c8491" stroke="#1f2937" strokeWidth="0.9" />
                <rect x="-33" y="8" width="7" height="15" rx="2" fill="#c7952f" stroke={walleOutline} strokeWidth="0.9" />
                <path d="M-33,23 L-36,29.5 M-26,23 L-24,29.5" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>
            <g ref={walleArmRWrapRef}>
              <g ref={walleRightArmRef}>
                <rect x="18" y="2" width="11" height="7" rx="2" fill="#7c8491" stroke="#1f2937" strokeWidth="0.9" />
                <rect x="26" y="8" width="7" height="15" rx="2" fill="#c7952f" stroke={walleOutline} strokeWidth="0.9" />
                <path d="M26,23 L24,29.5 M33,23 L36,29.5" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>

            <g ref={walleFaceDetailsRef}>
              <line x1="-15" y1="8" x2="15" y2="8" stroke="#5c3e10" strokeWidth="1.1" />
              <line x1="-15" y1="22" x2="15" y2="22" stroke="#5c3e10" strokeWidth="0.9" opacity="0.7" />
              <rect x="1" y="-1" width="12" height="6" rx="1" fill="#181c22" stroke="#4b5563" strokeWidth="0.7" />
              <rect ref={walleBatteryBarRef} x="2.5" y="0.5" width="8.5" height="3" rx="0.5" fill={isTron ? "#00f0ff" : "#facc15"} />
              <rect x="-13" y="24" width="26" height="6.2" rx="1" fill="#f3f4f6" opacity="0.95" />
              <text x="-2.5" y="29.1" textAnchor="middle" fill="#111827" fontSize="4.9" fontWeight="800" fontFamily="sans-serif">
                WALL
              </text>
              <circle cx="6.2" cy="27.1" r="2.1" fill="#dc2626" />
              <text x="10.2" y="29.1" textAnchor="middle" fill="#f9fafb" fontSize="4.4" fontWeight="800" fontFamily="sans-serif">
                E
              </text>
              <rect x="-14" y="10" width="6" height="3" rx="1" fill="#8f541a" opacity="0.48" />
            </g>

            <g ref={walleNeckRef}>
              <rect x="-4.2" y="-18" width="8.4" height="15" rx="2" fill="#6b7280" stroke="#1f2937" strokeWidth="0.9" />
              <line x1="-4.2" y1="-13" x2="4.2" y2="-13" stroke="#1f2937" strokeWidth="1" />
              <line x1="-4.2" y1="-8" x2="4.2" y2="-8" stroke="#1f2937" strokeWidth="1" />
              <g ref={walleHeadRef}>
                <g ref={walleLeftEyeRef}>
                  <path d="M-19.5,-29.5 L-4,-29.5 Q-2,-24 -4,-17.5 L-17.5,-17.5 Q-21.5,-23 -19.5,-29.5 Z" fill="#c7d0dc" stroke={isTron ? "#0a5766" : "#374151"} strokeWidth="1.2" />
                  <line x1="-18" y1="-28.5" x2="-5" y2="-28.5" stroke="#ffffff" strokeWidth="1.1" opacity="0.85" />
                  <rect x="-17" y="-27.5" width="12.5" height="8.5" rx="3.2" fill="#09101a" stroke="#374151" strokeWidth="0.9" />
                  <circle ref={walleLeftPupilRef} cx="-9.5" cy="-24" r="3.2" fill="#1e293b" stroke={isTron ? "#00f0ff" : "#94a3b8"} strokeWidth="0.7" />
                  <circle cx="-11" cy="-25.6" r="1.25" fill="#ffffff" opacity="0.95" />
                  <rect ref={walleLeftLidRef} x="-17.5" y="-28" width="13.5" height="0" rx="2" fill="#9ca3af" />
                </g>
                <g ref={walleRightEyeRef}>
                  <path d="M4,-29.5 L19.5,-29.5 Q21.5,-23 17.5,-17.5 L4,-17.5 Q2,-24 4,-29.5 Z" fill="#c7d0dc" stroke={isTron ? "#0a5766" : "#374151"} strokeWidth="1.2" />
                  <line x1="5" y1="-28.5" x2="18" y2="-28.5" stroke="#ffffff" strokeWidth="1.1" opacity="0.85" />
                  <rect x="4.5" y="-27.5" width="12.5" height="8.5" rx="3.2" fill="#09101a" stroke="#374151" strokeWidth="0.9" />
                  <circle ref={walleRightPupilRef} cx="9.5" cy="-24" r="3.2" fill="#1e293b" stroke={isTron ? "#00f0ff" : "#94a3b8"} strokeWidth="0.7" />
                  <circle cx="8" cy="-25.6" r="1.25" fill="#ffffff" opacity="0.95" />
                  <rect ref={walleRightLidRef} x="4" y="-28" width="13.5" height="0" rx="2" fill="#9ca3af" />
                </g>
                <rect x="-4" y="-25" width="8" height="4.2" rx="1" fill="#6b7280" stroke="#1f2937" strokeWidth="0.8" />
              </g>
            </g>
          </g>
        </g>

      </>
    );
  }
);

RoomDroids.displayName = "RoomDroids";

export default RoomDroids;
