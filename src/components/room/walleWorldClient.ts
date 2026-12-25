export type WorldTarget =
  | "plant"
  | "bookshelf"
  | "tooldesk"
  | "lamp"
  | "monitor"
  | "tablet"
  | "tweets"
  | "contact"
  | "telescope"
  | "credenza"
  | "chair"
  | "execdesk"
  | "umbrel"
  | "vacuum"
  | "window"
  | "moon"
  | "center"
  | "rugLeft"
  | "rugRight";

export type WorldAction =
  | "goTo"
  | "push"
  | "pull"
  | "lift"
  | "tap"
  | "boop"
  | "poke"
  | "inspect"
  | "spin"
  | "hop"
  | "dance"
  | "wave"
  | "peek"
  | "stare"
  | "tidy"
  | "circle"
  | "hideBehind"
  | "nap"
  | "chase"
  | "crouch"
  | "toggleLamp"
  | "bow";

export type EyeMode = "happy" | "curious" | "sleepy" | "shy" | "surprised" | "focused" | "wink";
export type ArmPose = "wave" | "reach" | "carry" | "tuck" | "cheer" | "shrug" | "idle";

export interface WorldCommand {
  target?: WorldTarget;
  x?: number;
  y?: number;
  action: WorldAction;
  eyes: EyeMode;
  arms: ArmPose;
  duration: number;
  move?: { speed?: number; hop?: boolean; spin?: boolean };
  say?: string;
  model?: string;
}

export interface ServerHealth {
  ok: boolean;
  model?: string;
  modelLoaded?: boolean;
}

export async function checkWalleHealth(): Promise<ServerHealth> {
  try {
    const r = await fetch("/api/walle/health", { cache: "no-store" });
    if (!r.ok) return { ok: false };
    return (await r.json()) as ServerHealth;
  } catch {
    return { ok: false };
  }
}

export interface StreamActParams {
  trigger: "greet" | "autonomy" | "clicked" | "chat" | "modal";
  message?: string;
  touchZone?: "head" | "body" | "treads";
  touchStreak?: number;
  signal?: AbortSignal;
  onMove?: (cmd: WorldCommand) => void;
  onToken?: (textSoFar: string) => void;
  onCommand?: (cmd: WorldCommand) => void;
  onError?: (err: string) => void;
}

/** Stateless SSE stream: instant decoupled JS movement + plain-text LLM speech */
export async function streamWalleAction(params: StreamActParams): Promise<WorldCommand | null> {
  try {
    const res = await fetch("/api/walle/act", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: params.signal,
      body: JSON.stringify({
        trigger: params.trigger,
        message: params.message,
        touchZone: params.touchZone,
        touchStreak: params.touchStreak,
      }),
    });

    if (!res.ok || !res.body) {
      if (res.status !== 429) params.onError?.(`HTTP ${res.status}`);
      return null;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalCommand: WorldCommand | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split("\n\n");
      buffer = frames.pop() || "";

      for (const frame of frames) {
        const lines = frame.split("\n");
        let eventName = "message";
        let dataStr = "";
        for (const line of lines) {
          if (line.startsWith("event:")) eventName = line.slice(6).trim();
          else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;

        try {
          const payload = JSON.parse(dataStr);
          if (eventName === "move") {
            params.onMove?.(payload as WorldCommand);
          } else if (eventName === "token" && typeof payload.t === "string") {
            if (payload.t) params.onToken?.(payload.t);
          } else if (eventName === "command") {
            finalCommand = payload as WorldCommand;
            params.onCommand?.(finalCommand);
          } else if (eventName === "error") {
            params.onError?.(payload.error || "Stream error");
          }
        } catch {
          // ignore incomplete SSE JSON frame
        }
      }
    }

    return finalCommand;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return null;
    params.onError?.(err instanceof Error ? err.message : "Network error");
    return null;
  }
}
