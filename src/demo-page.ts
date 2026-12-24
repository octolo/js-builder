import { escapeHtml } from "@octolo/js-ui";
import { isRecord } from "./demo.ts";

export interface DemoCodeSource {
  id: string;
  label: string;
  panelId: string;
  codeId: string;
}

export const defaultDemoCodeSources: DemoCodeSource[] = [
  { id: "js", label: "JavaScript", panelId: "demo-js-panel", codeId: "demo-code" },
  { id: "html", label: "HTML", panelId: "demo-html-panel", codeId: "demo-html" }
];

export function showInitializationError(error: unknown): void {
  const message = document.createElement("pre");
  message.className = "demo-error";
  message.textContent =
    `Demo initialization failed: ${error instanceof Error ? error.message : String(error)}`;
  document.body.prepend(message);
  document.documentElement.dataset.demoError = "true";
  console.error(error);
}

export function decodeHash(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return "";
  }
}

const demoScriptLoads = new Map<string, Promise<void>>();

export function loadDemoScript(url: string): Promise<void> {
  const existing = demoScriptLoads.get(url);
  if (existing) return existing;
  const pending = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error(`Unable to load ${url}`)),
      { once: true }
    );
    document.head.append(script);
  });
  demoScriptLoads.set(url, pending);
  pending.catch(() => demoScriptLoads.delete(url));
  return pending;
}

export async function ensureFrameworkPreview(options: {
  framework: string;
  previewApi: (framework: string) => { mountPreview?: unknown } | undefined;
  bundleUrl: (framework: string) => string;
}): Promise<void> {
  if (options.framework !== "react" && options.framework !== "vue") return;
  const existing = options.previewApi(options.framework);
  if (existing && typeof existing.mountPreview === "function") return;
  await loadDemoScript(options.bundleUrl(options.framework));
  const loaded = options.previewApi(options.framework);
  if (!loaded || typeof loaded.mountPreview !== "function") {
    throw new TypeError(`${options.framework} preview bundle did not expose mountPreview`);
  }
}

export function validatePresetRecords(
  value: unknown,
  extra?: (preset: Record<string, unknown>) => boolean
): Record<string, unknown>[] {
  if (!Array.isArray(value)) throw new TypeError("Invalid preset catalog");
  const ids = new Set<string>();
  for (const preset of value) {
    if (
      !isRecord(preset) ||
      typeof preset.id !== "string" ||
      !preset.id ||
      typeof preset.title !== "string" ||
      typeof preset.description !== "string" ||
      typeof preset.category !== "string" ||
      extra?.(preset) === false
    ) {
      throw new TypeError("Invalid preset record");
    }
    if (ids.has(preset.id)) throw new TypeError(`Duplicate preset id: ${preset.id}`);
    ids.add(preset.id);
  }
  return value as Record<string, unknown>[];
}

export function createWorkspaceTitle(text: string): HTMLHeadingElement {
  const heading = document.createElement("h2");
  heading.className = "demo-workspace-panel-title";
  heading.textContent = text;
  return heading;
}

export function wrapWorkspacePanel(
  panel: HTMLElement,
  className: string,
  title: string | HTMLElement
): void {
  const wrapper = document.createElement("section");
  wrapper.className = `demo-workspace-panel ${className}`;
  panel.replaceWith(wrapper);
  wrapper.append(
    typeof title === "string" ? createWorkspaceTitle(title) : title,
    panel
  );
}

export function createClassicDocument(options: {
  title: string;
  stylesheets: string[];
  scripts: string[];
  inlineScript: string;
}): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(options.title)}</title>`,
    ...options.stylesheets.flatMap((href) => [
      '  <link rel="stylesheet"',
      `    href="${escapeHtml(href)}">`
    ]),
    "</head>",
    "<body>",
    '  <div id="app"></div>',
    ...options.scripts.flatMap((src) => [
      "  <script",
      `    src="${escapeHtml(src)}">`,
      "  </script>"
    ]),
    "  <script>",
    ...options.inlineScript.replaceAll("<", "\\u003c").split("\n")
      .map((line) => line ? `    ${line}` : ""),
    "  </script>",
    "</body>",
    "</html>"
  ].join("\n");
}

export function mountDemoPage(sources: DemoCodeSource[] = defaultDemoCodeSources): void {
  if (document.querySelector(".demo-preset-page")) return;
  const main = document.createElement("main");
  main.className = "demo-preset-page";
  const section = document.createElement("section");
  section.className = "demo-preset-content";
  section.setAttribute("aria-label", "Selected preset");
  const controls = document.createElement("div");
  controls.id = "preset-controls";
  controls.hidden = true;
  const builder = document.createElement("div");
  builder.id = "builder";
  const renderer = document.createElement("div");
  renderer.id = "preset-renderer";
  renderer.hidden = true;
  const codePanel = document.createElement("section");
  codePanel.id = "demo-code-panel";
  codePanel.setAttribute("aria-label", "Preset configuration");
  codePanel.hidden = true;
  const tabs = document.createElement("fieldset");
  tabs.className = "demo-code-heading demo-code-tabs demo-segmented-switch";
  tabs.setAttribute("aria-label", "Code source");
  for (const [index, source] of sources.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.demoSource = source.id;
    button.setAttribute("aria-pressed", String(index === 0));
    button.setAttribute("aria-controls", source.panelId);
    button.textContent = source.label;
    if (index > 0) tabs.append(" ");
    tabs.append(button);
    const panel = document.createElement("pre");
    panel.id = source.panelId;
    panel.hidden = index !== 0;
    const code = document.createElement("code");
    code.id = source.codeId;
    panel.append(code);
    codePanel.append(panel);
  }
  codePanel.prepend(tabs);
  section.append(controls, builder, renderer, codePanel);
  main.append(section);
  document.body.append(main);
}

export function initializeSourceSwitch(
  panel: HTMLElement,
  sources: DemoCodeSource[],
  update: (visibleId: string) => void
): void {
  const buttons = panel.querySelectorAll("[data-demo-source]");
  const panels = sources.map((source) => {
    const element = panel.querySelector(`#${source.panelId}`);
    const code = panel.querySelector(`#${source.codeId}`);
    if (!(element instanceof HTMLElement) || !(code instanceof HTMLElement)) {
      throw new TypeError("Missing code source panels");
    }
    return { ...source, element, code };
  });
  const show = (visibleId: string) => {
    for (const button of buttons) {
      button.setAttribute(
        "aria-pressed",
        String(button.getAttribute("data-demo-source") === visibleId)
      );
    }
    for (const source of panels) source.element.hidden = source.id !== visibleId;
    update(visibleId);
  };
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const source = button.getAttribute("data-demo-source");
      if (source) show(source);
    });
  }
  const observer = new MutationObserver(() => {
    const visible = panels.find((source) => !source.element.hidden);
    if (visible) update(visible.id);
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true
  });
}
