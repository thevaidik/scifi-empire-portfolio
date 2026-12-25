import { BehaviourTree, State } from "mistreevous";
import type { RoomObjectId } from "@/data/portfolioData";
import type { ArmPose, EyeMode, WorldAction, WorldCommand, WorldTarget } from "./walleWorldClient";

export type WalleMood = "curious" | "playful" | "shy" | "proud" | "sleepy";

export interface WallePerception {
  umbrelDrift: number;
  vacDistance: number;
  cursorActive: boolean;
  cursorDist: number;
  cursorX: number;
  cursorY: number;
}

export interface WorldPlan {
  target: WorldTarget | "coords";
  x?: number;
  y?: number;
  action: WorldAction;
  eyes: EyeMode;
  arms: ArmPose;
  duration: number;
  speed?: number;
  hop?: boolean;
  spin?: boolean;
  source: "llm" | "bt";
}

export interface BrainSnapshot {
  mood: WalleMood;
  target: string;
  action: string;
  touches: number;
  lastLine: string;
}

// Floor stand coordinates + visual look target for every interactable prop in the penthouse
export const WORLD_ANCHORS: Record<
  WorldTarget,
  { standX: number; standY: number; lookX: number; lookY: number; label: string }
> = {
  plant: { standX: 162, standY: 642, lookX: 130, lookY: 515, label: "Plant" },
  bookshelf: { standX: 252, standY: 652, lookX: 245, lookY: 420, label: "Bookshelf" },
  tooldesk: { standX: 448, standY: 682, lookX: 451, lookY: 495, label: "Tool Desk" },
  lamp: { standX: 642, standY: 662, lookX: 634, lookY: 455, label: "Lamp" },
  monitor: { standX: 858, standY: 662, lookX: 858, lookY: 418, label: "Monitor" },
  tablet: { standX: 1038, standY: 664, lookX: 1044, lookY: 452, label: "Tablet" },
  tweets: { standX: 632, standY: 680, lookX: 630, lookY: 515, label: "Tweets Card" },
  contact: { standX: 1110, standY: 682, lookX: 1108, lookY: 512, label: "Letter Tray" },
  telescope: { standX: 1218, standY: 642, lookX: 1228, lookY: 428, label: "Telescope" },
  credenza: { standX: 1358, standY: 696, lookX: 1380, lookY: 585, label: "Credenza" },
  chair: { standX: 860, standY: 736, lookX: 860, lookY: 660, label: "Chair" },
  execdesk: { standX: 775, standY: 688, lookX: 860, lookY: 530, label: "Desk" },
  umbrel: { standX: 980, standY: 696, lookX: 1028, lookY: 660, label: "Umbrel" },
  vacuum: { standX: 520, standY: 760, lookX: 520, lookY: 760, label: "Vacuum" },
  window: { standX: 760, standY: 640, lookX: 800, lookY: 280, label: "Window" },
  moon: { standX: 1165, standY: 644, lookX: 1216, lookY: 192, label: "Moon" },
  center: { standX: 760, standY: 760, lookX: 800, lookY: 520, label: "Center" },
  rugLeft: { standX: 430, standY: 772, lookX: 430, lookY: 640, label: "Left Rug" },
  rugRight: { standX: 1140, standY: 778, lookX: 1140, lookY: 640, label: "Right Rug" },
};

const MODAL_TO_TARGET: Record<RoomObjectId, WorldTarget> = {
  bookshelf: "bookshelf",
  opensource: "bookshelf",
  server: "umbrel",
  tools: "tooldesk",
  resume: "monitor",
  apps: "tablet",
  tweets: "tweets",
  contact: "contact",
  interests: "telescope",
  contributions: "credenza",
};

const AUTONOMOUS_TARGETS: WorldTarget[] = [
  "plant",
  "bookshelf",
  "tooldesk",
  "lamp",
  "monitor",
  "tablet",
  "tweets",
  "contact",
  "telescope",
  "credenza",
  "chair",
  "umbrel",
  "vacuum",
  "rugLeft",
  "rugRight",
  "center",
];

// Clean Behaviour Tree (MDSL) — zero energy/affection meters, zero preset lines!
const BT_DEFINITION = `root {
  selector {
    sequence {
      condition [IsOverPoked]
      action [ActShy]
    }
    sequence {
      condition [HasLlmPlan]
      action [ActLlm]
    }
    sequence {
      condition [HasPendingProp]
      action [ActPeekProp]
    }
    sequence {
      condition [ShouldTidyUmbrel]
      action [ActTidyUmbrel]
    }
    action [ActExploreWorld]
  }
}`;

function cryptoRand(): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

export class WalleBrain {
  public mood: WalleMood = "curious";
  public currentPlan: WorldPlan = {
    target: "umbrel",
    action: "push",
    eyes: "curious",
    arms: "reach",
    duration: 4.5,
    source: "bt",
  };
  public lastLine = "";
  public touches = 0;

  private pokeTimestamps: number[] = [];
  private shyCooldown = 0;
  private pendingProp: WorldTarget | null = null;
  private llmQueue: WorldPlan | null = null;
  private lastPerception: WallePerception = {
    umbrelDrift: 0,
    vacDistance: 240,
    cursorActive: false,
    cursorDist: 999,
    cursorX: 800,
    cursorY: 450,
  };
  private tree: BehaviourTree;

  constructor() {
    this.tree = new BehaviourTree(BT_DEFINITION, this.buildAgent());
  }

  private buildAgent() {
    return {
      IsOverPoked: () => this.shyCooldown > 0,
      ActShy: () => {
        this.mood = "shy";
        this.currentPlan = {
          target: "chair",
          action: "hideBehind",
          eyes: "shy",
          arms: "tuck",
          duration: 3.0,
          source: "bt",
        };
        return State.SUCCEEDED;
      },

      HasLlmPlan: () => this.llmQueue !== null,
      ActLlm: () => {
        const next = this.llmQueue;
        this.llmQueue = null;
        if (!next) return State.FAILED;
        this.currentPlan = next;
        this.mood = next.eyes === "sleepy" ? "sleepy" : next.eyes === "happy" ? "playful" : next.eyes === "shy" ? "shy" : "curious";
        return State.SUCCEEDED;
      },

      HasPendingProp: () => this.pendingProp !== null,
      ActPeekProp: () => {
        const t = this.pendingProp;
        this.pendingProp = null;
        if (!t) return State.FAILED;
        this.mood = "curious";
        this.currentPlan = {
          target: t,
          action: "inspect",
          eyes: "curious",
          arms: "reach",
          duration: 3.6,
          source: "bt",
        };
        return State.SUCCEEDED;
      },

      ShouldTidyUmbrel: () => this.lastPerception.umbrelDrift > 210,
      ActTidyUmbrel: () => {
        this.mood = "proud";
        this.currentPlan = {
          target: "umbrel",
          action: "tidy",
          eyes: "focused",
          arms: "carry",
          duration: 5.5,
          source: "bt",
        };
        return State.SUCCEEDED;
      },

      ActExploreWorld: () => {
        const targets = AUTONOMOUS_TARGETS.filter((t) => t !== this.currentPlan.target);
        const target = targets[Math.floor(cryptoRand() * targets.length)] || "center";
        const actionsByTarget: Partial<Record<WorldTarget, WorldAction[]>> = {
          umbrel: ["push", "tap", "lift", "boop"],
          chair: ["push", "spin", "circle", "hideBehind"],
          lamp: ["inspect", "tap"],
          plant: ["poke", "inspect", "peek"],
          bookshelf: ["inspect", "tap", "peek"],
          tooldesk: ["tap", "boop", "inspect"],
          telescope: ["inspect", "stare", "peek"],
          credenza: ["pull", "tap", "hideBehind"],
          vacuum: ["chase", "circle", "hop"],
        };
        const pool = actionsByTarget[target] || ["goTo", "spin", "hop", "dance", "wave", "crouch", "bow"];
        const action = pool[Math.floor(cryptoRand() * pool.length)];
        this.mood = action === "dance" || action === "hop" ? "playful" : "curious";
        this.currentPlan = {
          target,
          action,
          eyes: action === "dance" || action === "hop" ? "happy" : "curious",
          arms: action === "wave" ? "wave" : action === "dance" ? "cheer" : "reach",
          duration: 3.6 + cryptoRand() * 2.2,
          source: "bt",
        };
        return State.SUCCEEDED;
      },
    };
  }

  public applyServerCommand(cmd: WorldCommand) {
    const plan: WorldPlan = {
      target: cmd.target ? cmd.target : cmd.x !== undefined || cmd.y !== undefined ? "coords" : this.currentPlan.target,
      x: cmd.x,
      y: cmd.y,
      action: cmd.action,
      eyes: cmd.eyes,
      arms: cmd.arms,
      duration: cmd.duration || 4.2,
      speed: cmd.move?.speed,
      hop: cmd.move?.hop,
      spin: cmd.move?.spin,
      source: "llm",
    };
    if (cmd.say) this.lastLine = cmd.say;
    this.llmQueue = plan;
  }

  public update(dt: number, perception: WallePerception, needsNewPlan: boolean): { changed: boolean; plan: WorldPlan } {
    this.lastPerception = perception;
    if (this.shyCooldown > 0) this.shyCooldown = Math.max(0, this.shyCooldown - dt);

    const interrupt =
      (this.shyCooldown > 0 && this.currentPlan.action !== "hideBehind") ||
      this.llmQueue !== null ||
      this.pendingProp !== null;

    if (needsNewPlan || interrupt) {
      this.tree.step();
      return { changed: true, plan: this.currentPlan };
    }

    return { changed: false, plan: this.currentPlan };
  }

  public onTouch(): { overPoked: boolean; streak: number } {
    const now = Date.now();
    this.pokeTimestamps = this.pokeTimestamps.filter((t) => now - t < 3500);
    this.pokeTimestamps.push(now);
    this.touches += 1;
    const streak = this.pokeTimestamps.length;

    if (streak >= 4) {
      this.shyCooldown = 2.6;
      return { overPoked: true, streak };
    }
    return { overPoked: false, streak };
  }

  public notifyModalOpened(id: RoomObjectId | null) {
    if (!id) return;
    this.pendingProp = MODAL_TO_TARGET[id];
  }

  public getStateSummary(): string {
    return `mood=${this.mood}, target=${this.currentPlan.target}, action=${this.currentPlan.action}, umbrelDrift=${Math.round(this.lastPerception.umbrelDrift)}px, vacDist=${Math.round(this.lastPerception.vacDistance)}px`;
  }

  public getSnapshot(): BrainSnapshot {
    return {
      mood: this.mood,
      target: String(this.currentPlan.target),
      action: this.currentPlan.action,
      touches: this.touches,
      lastLine: this.lastLine,
    };
  }
}
