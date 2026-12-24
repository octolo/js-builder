import { readHexColor } from "@octolo/js-ui";

export type DemoScheme = "auto" | "light" | "dark";
export type DemoFramework = "vanilla" | "vanilla-classic" | "react" | "vue";
export type DemoView =
  | "builder"
  | "playground"
  | "code"
  | "builder-playground"
  | "builder-code"
  | "playground-code"
  | "all"
  | "none";
export type WorkspacePanel = "builder" | "playground" | "code";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function fieldName(name: string): string {
  return name.endsWith(".value") ? name.slice(0, -".value".length) : name;
}

export function isOneOf<Value extends string>(
  value: unknown,
  values: readonly Value[]
): value is Value {
  return typeof value === "string" && values.includes(value as Value);
}

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && readHexColor(value) !== undefined;
}

export function normalizeColorScheme(value: unknown): DemoScheme {
  return value === "light" || value === "dark" ? value : "auto";
}

export function requireElement<Element extends HTMLElement>(
  element: Element | null
): Element {
  if (!element) throw new TypeError("Missing demo shell control");
  return element;
}

export function flattenFormValues(
  values: Record<string, unknown>
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    next[key] = isRecord(value) && "value" in value ? value.value : value;
  }
  return next;
}

export function viewPanels(view: DemoView): Set<WorkspacePanel> {
  if (view === "none") return new Set();
  if (view === "all") return new Set(["builder", "playground", "code"]);
  if (view === "builder-playground") return new Set(["builder", "playground"]);
  if (view === "builder-code") return new Set(["builder", "code"]);
  if (view === "playground-code") return new Set(["playground", "code"]);
  return new Set([view]);
}

export function workspaceView(panels: Set<WorkspacePanel>): DemoView {
  if (panels.size === 0) return "none";
  if (panels.size === 3) return "all";
  const builder = panels.has("builder");
  const playground = panels.has("playground");
  const code = panels.has("code");
  if (builder && playground) return "builder-playground";
  if (builder && code) return "builder-code";
  if (playground && code) return "playground-code";
  if (builder) return "builder";
  if (playground) return "playground";
  return "code";
}
