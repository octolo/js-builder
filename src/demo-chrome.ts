import { createDrawer, type Drawer } from "@octolo/js-overlay";
import { sampleCssColor, toHex } from "@octolo/js-ui";
import {
  isHexColor,
  isOneOf,
  requireElement,
  viewPanels,
  workspaceView,
  type DemoFramework,
  type DemoScheme,
  type DemoView,
  type WorkspacePanel
} from "./demo.ts";

export const automaticPickerSwatch = "#cbd5e1";
export const rootFontSizePx = 16;

export const workspaceLabels: Record<WorkspacePanel, string> = {
  builder: "Builder",
  playground: "Playground",
  code: "Code | Source"
};

export const workspaceViews = [
  "builder",
  "playground",
  "code",
  "builder-playground",
  "builder-code",
  "playground-code",
  "all",
  "none"
] as const satisfies readonly DemoView[];

export const demoIconMarkup = {
  lockClosed: '<span class="demo-symbol" aria-hidden="true">🔒</span>',
  lockOpen: '<span class="demo-symbol" aria-hidden="true">🔓</span>',
  settings: '<span class="demo-symbol" aria-hidden="true">⚙</span>',
  moon: '<span class="demo-symbol" aria-hidden="true">☾</span>',
  sun: '<span class="demo-symbol" aria-hidden="true">☀</span>',
  auto: '<span class="demo-symbol" aria-hidden="true">◐</span>',
  broom: '<span class="demo-symbol" aria-hidden="true">🧹</span>'
};

export interface DemoPresetSummary {
  id: string;
  title: string;
  description: string;
  category: string;
}

export interface DemoSelectorHandle {
  setValue(value: string): void;
  destroy(): void;
}

export interface DemoFormAdapter {
  renderForm(
    host: HTMLElement,
    config: unknown,
    options: { colorScheme: DemoScheme }
  ): HTMLFormElement;
  destroyForm(form: HTMLFormElement): void;
  readForm(form: HTMLFormElement): Record<string, unknown>;
}

export function demoFrameworks(classicGlobal: string, product: string): DemoPresetSummary[] {
  return [
    {
      id: "vanilla",
      title: "Vanilla (ES modules)",
      category: "Framework",
      description: "JavaScript imports for a module-based project."
    },
    {
      id: "vanilla-classic",
      title: "Vanilla (classic)",
      category: "Framework",
      description: `HTML script tags and the global ${classicGlobal} API.`
    },
    {
      id: "react",
      title: "React",
      category: "Framework",
      description: `React ${product} integration.`
    },
    {
      id: "vue",
      title: "Vue",
      category: "Framework",
      description: `Vue ${product} integration.`
    }
  ];
}

export function resetPresetControl(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target.dataset.fieldServiceAction === "resetPreset") return target;
  return target.closest<HTMLElement>(
    '[data-field-service="resetPreset"], [data-field-service-action="resetPreset"]'
  );
}

export function consumeResetPreset(target: EventTarget | null): boolean {
  const control = resetPresetControl(target);
  if (!control) return false;
  if (control instanceof HTMLInputElement && control.type === "checkbox") {
    if (!control.checked) return false;
    control.checked = false;
  }
  return true;
}

export function readPreferenceChoice<Value extends string>(
  value: unknown,
  choices: readonly Value[],
  message: string
): Value | undefined {
  if (value === undefined) return undefined;
  if (!isOneOf(value, choices)) throw new TypeError(message);
  return value;
}

export function readOptionalPixels(value: unknown, message: string): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const dimension = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(dimension) || dimension < 0) throw new TypeError(message);
  return dimension;
}

export function readPreferenceColors(
  parsed: Record<string, unknown>
): { primaryColor?: string; secondaryColor?: string } {
  const colors: { primaryColor?: string; secondaryColor?: string } = {};
  for (const key of ["primaryColor", "secondaryColor"] as const) {
    const color = parsed[key];
    if (color === undefined) continue;
    if (!isHexColor(color)) throw new TypeError(`Invalid ${key} preference`);
    colors[key] = color;
  }
  return colors;
}

export function saveDemoPreferences(key: string, preferences: unknown): void {
  localStorage.setItem(key, JSON.stringify(preferences));
}

export function clearDemoLocalStorage(prefix: string): void {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
}

export function colorFormValues(
  colors: Record<string, string | undefined>
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const [key, color] of Object.entries(colors)) {
    values[`${key}Enabled`] = color !== undefined;
    values[key] = color ?? automaticPickerSwatch;
  }
  return values;
}

export function resolveProbeColors(
  probe: HTMLElement,
  colors: Record<string, string>
): Record<string, string> {
  document.body.append(probe);
  try {
    const values: Record<string, string> = {};
    for (const [name, color] of Object.entries(colors)) {
      values[`${name}Default`] = toHex(sampleCssColor(color, probe));
    }
    return values;
  } finally {
    probe.remove();
  }
}

export function createColorProbe(
  className: string,
  dataset: Record<string, string>
): HTMLDivElement {
  const probe = document.createElement("div");
  probe.className = className;
  for (const [key, value] of Object.entries(dataset)) probe.dataset[key] = value;
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none";
  return probe;
}

function setPaletteColorControl(
  control: HTMLInputElement,
  values: Record<string, unknown>,
  name: string,
  value: unknown
): void {
  const enabled = values[`${name}Enabled`] === true;
  const fallback = values[`${name}Default`];
  control.value = enabled && typeof value === "string" && value !== ""
    ? value
    : (typeof fallback === "string" ? fallback : automaticPickerSwatch);
  control.closest(".demo-settings-color")?.classList.toggle(
    "demo-settings-color-unset",
    !enabled
  );
}

export function setSettingsFormValue(
  form: HTMLFormElement,
  values: Record<string, unknown>,
  name: string,
  value: unknown
): void {
  const control = form.elements.namedItem(name)
    ?? form.elements.namedItem(`${name}.value`);
  if (control instanceof HTMLInputElement && control.type === "checkbox") {
    control.checked = value === true;
    return;
  }
  if (control instanceof HTMLInputElement && control.type === "color" &&
    (name === "primaryColor" || name === "secondaryColor")) {
    setPaletteColorControl(control, values, name, value);
    return;
  }
  if (control instanceof HTMLInputElement ||
    control instanceof HTMLSelectElement ||
    control instanceof HTMLTextAreaElement) {
    control.value = value === undefined ? "" : String(value);
  }
}

export function setSettingsFormValues(
  form: HTMLFormElement,
  values: Record<string, unknown>
): void {
  for (const [name, value] of Object.entries(values)) {
    setSettingsFormValue(form, values, name, value);
  }
}

export function flattenAdapterValues(
  values: Record<string, unknown>
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    next[key] = value && typeof value === "object" && !Array.isArray(value) && "value" in value
      ? (value as { value: unknown }).value
      : value;
  }
  return next;
}

export function createSearchableSelector(
  adapter: DemoFormAdapter,
  host: HTMLElement,
  label: string,
  field: string,
  options: DemoPresetSummary[],
  selectedId: string,
  getColorScheme: () => DemoScheme,
  onChange: (id: string) => void,
  onReset?: () => void,
  afterMount?: (form: HTMLFormElement) => void,
  schemeEvent?: string
): DemoSelectorHandle {
  const catalogUrl = URL.createObjectURL(new Blob(
    [JSON.stringify({
      results: options.map((option) => ({
        id: option.id,
        title: option.title,
        subtitle: `${option.category} · ${option.description}`
      }))
    })],
    { type: "application/json" }
  ));
  let form: HTMLFormElement | undefined;
  const createConfig = (value: string) => ({
    fields: [
      {
        type: "field",
        inputType: "selectapi",
        name: field,
        label,
        placeholder: `Search and select a ${label.toLowerCase()}`,
        url: catalogUrl,
        listPath: "results",
        valuePath: "id",
        displayPath: "title",
        hintPath: "subtitle",
        optionDisplay: "stacked",
        selectedDisplay: "stacked",
        services: onReset ? [{
          type: "checkbox",
          name: "resetPreset",
          title: "Reset preset",
          position: "left",
          stateIcons: {
            false: { text: "↻" },
            true: { text: "↻" }
          }
        }] : [],
        search: true,
        value
      }
    ]
  });
  const handleChange = (event: Event) => {
    if (consumeResetPreset(event.target)) {
      onReset?.();
      return;
    }
    if (!form) return;
    const value = flattenAdapterValues(adapter.readForm(form))[field];
    if (typeof value === "string" && value && value !== selectedId) {
      selectedId = value;
      onChange(value);
    }
  };
  host.addEventListener("change", handleChange, true);
  const handleReset = (event: Event) => {
    if (consumeResetPreset(event.target)) onReset?.();
  };
  host.addEventListener("jdf-service-action", handleReset);
  const mount = (value: string) => {
    if (form) adapter.destroyForm(form);
    form = adapter.renderForm(host, createConfig(value), {
      colorScheme: getColorScheme()
    });
    afterMount?.(form);
  };
  const remount = () => mount(selectedId);
  if (schemeEvent) document.addEventListener(schemeEvent, remount);
  mount(selectedId);
  return {
    setValue(value) {
      if (value !== selectedId) {
        selectedId = value;
        mount(value);
      }
    },
    destroy() {
      if (schemeEvent) document.removeEventListener(schemeEvent, remount);
      host.removeEventListener("change", handleChange, true);
      host.removeEventListener("jdf-service-action", handleReset);
      if (form) adapter.destroyForm(form);
      form = undefined;
      URL.revokeObjectURL(catalogUrl);
    }
  };
}

export interface DemoChrome {
  header: HTMLElement;
  settingsButton: HTMLButtonElement;
  workspaceSwitch: HTMLElement;
  drawer: HTMLElement;
  settingsDrawer: Drawer;
  formHost: HTMLElement;
  closeButton: HTMLButtonElement;
  schemeMedia: MediaQueryList;
}

export function mountDemoChrome(options: {
  bodyClass: string;
  brandMark: string;
  brandName: string;
  brandLabel: string;
  drawerIntro: string;
}): DemoChrome {
  const header = document.createElement("header");
  header.className = "demo-header";
  header.innerHTML = `
    <div class="demo-header-inner">
      <a class="demo-brand" href="./index.html" aria-label="${options.brandLabel}">
        <span class="demo-brand-mark" aria-hidden="true">${options.brandMark}</span>
        <span class="demo-brand-copy"><strong>${options.brandName}</strong><small>Interactive lab</small></span>
      </a>
      <div class="demo-header-spacer"></div>
      <div class="demo-header-controls">
        <div class="demo-selectors">
          <div class="demo-component-select-host"></div>
          <div class="demo-framework-select-host"></div>
        </div>
        <button class="demo-scheme-toggle" type="button"
          data-demo-scheme-toggle aria-label="Switch to dark interface"
          title="Switch to dark interface" data-demo-scheme="auto">${demoIconMarkup.auto}</button>
        <button class="demo-storage-clear" type="button"
          data-demo-storage-clear
          aria-label="Clear demo local storage"
          title="Clear demo local storage">${demoIconMarkup.broom}</button>
      </div>
    </div>`;

  const settingsButton = document.createElement("button");
  settingsButton.className = "demo-control demo-settings-toggle";
  settingsButton.type = "button";
  settingsButton.innerHTML = `${demoIconMarkup.settings}<span>Global options</span>`;
  settingsButton.setAttribute("aria-controls", "demo-settings");
  settingsButton.setAttribute("aria-expanded", "false");

  const workspaceSwitch = document.createElement("nav");
  workspaceSwitch.className = "demo-workspace-switch demo-segmented-switch";
  workspaceSwitch.setAttribute("aria-label", "Workspace layout");
  workspaceSwitch.innerHTML = `
    <button type="button" data-demo-view="builder" data-demo-lock="open"
      aria-pressed="false">${demoIconMarkup.lockOpen}<span>Builder</span></button>
    <button type="button" data-demo-view="playground" data-demo-lock="closed"
      aria-pressed="true">${demoIconMarkup.lockClosed}<span>Playground</span></button>
    <button type="button" data-demo-view="code" data-demo-lock="open"
      aria-pressed="false">${demoIconMarkup.lockOpen}<span>${workspaceLabels.code}</span></button>`;

  const drawer = document.createElement("div");
  drawer.className = "demo-settings";
  drawer.id = "demo-settings";
  drawer.innerHTML = `
    <div class="demo-drawer-heading">
      <div><p class="demo-eyebrow">Workspace</p><h2>Global options</h2></div>
      <button class="demo-icon-button" type="button" aria-label="Close global options">×</button>
    </div>
    <p class="demo-drawer-intro">${options.drawerIntro}</p>
    <div class="demo-settings-form"></div>`;

  document.body.classList.add("demo-shell", options.bodyClass);
  document.body.prepend(header);
  const settingsDrawer = createDrawer(drawer, {
    label: "Global demo options",
    side: "left",
    closeOnBackdrop: false,
    modal: false,
    theme: "none",
    onOpenChange(open) {
      settingsButton.setAttribute("aria-expanded", String(open));
    }
  });
  settingsDrawer.element.style.setProperty(
    "--jso-drawer-width",
    "min(23.5rem, calc(100vw - 1rem))"
  );
  settingsDrawer.element.parentElement?.addEventListener("pointerdown", (event) => {
    if (event.target === event.currentTarget && settingsDrawer.isOpen()) {
      settingsDrawer.close();
    }
  });
  const presetContent = document.querySelector(".demo-preset-content");
  if (presetContent instanceof HTMLElement) {
    presetContent.insertAdjacentElement("beforebegin", workspaceSwitch);
  }

  return {
    header,
    settingsButton,
    workspaceSwitch,
    drawer,
    settingsDrawer,
    formHost: requireElement(drawer.querySelector<HTMLElement>(".demo-settings-form")),
    closeButton: requireElement(drawer.querySelector<HTMLButtonElement>(".demo-icon-button")),
    schemeMedia: window.matchMedia("(prefers-color-scheme: dark)")
  };
}

export function nextInterfaceScheme(
  scheme: DemoScheme,
  schemeMedia: MediaQueryList
): DemoScheme {
  const systemScheme = schemeMedia.matches ? "dark" : "light";
  if (scheme === "auto") return systemScheme === "dark" ? "light" : "dark";
  if (scheme === systemScheme) return "auto";
  return systemScheme;
}

export function renderSchemeToggle(
  header: HTMLElement,
  scheme: DemoScheme,
  schemeMedia: MediaQueryList
): void {
  const toggle = requireElement(
    header.querySelector<HTMLButtonElement>("[data-demo-scheme-toggle]")
  );
  const isDark = scheme === "auto" ? schemeMedia.matches : scheme === "dark";
  const nextScheme = nextInterfaceScheme(scheme, schemeMedia);
  const nextLabel = nextScheme === "auto"
    ? "Switch to automatic interface mode"
    : `Switch to ${nextScheme} interface`;
  toggle.innerHTML = scheme === "auto"
    ? demoIconMarkup.auto
    : isDark ? demoIconMarkup.moon : demoIconMarkup.sun;
  toggle.dataset.demoScheme = scheme;
  toggle.setAttribute("aria-label", nextLabel);
  toggle.title = nextLabel;
}

export function updateWorkspaceButtons(
  workspaceSwitch: HTMLElement,
  view: DemoView
): void {
  document.documentElement.dataset.demoView = view;
  const visible = viewPanels(view);
  for (const button of workspaceSwitch.querySelectorAll<HTMLButtonElement>("[data-demo-view]")) {
    const panel = button.dataset.demoView;
    if (!panel || !isOneOf(panel, ["builder", "playground", "code"])) {
      throw new TypeError("Invalid workspace panel control");
    }
    const isActive = visible.has(panel);
    button.setAttribute("aria-pressed", String(isActive));
    button.dataset.demoLock = isActive ? "closed" : "open";
    const label = workspaceLabels[panel];
    button.setAttribute("aria-label", `${isActive ? "Deactivate" : "Activate"} ${label}`);
    button.innerHTML = `${isActive ? demoIconMarkup.lockClosed : demoIconMarkup.lockOpen}<span>${label}</span>`;
  }
}

export function bindWorkspaceSwitch(
  workspaceSwitch: HTMLElement,
  getView: () => DemoView,
  setView: (view: DemoView) => void
): void {
  for (const button of workspaceSwitch.querySelectorAll<HTMLButtonElement>("[data-demo-view]")) {
    button.addEventListener("click", () => {
      const panel = button.dataset.demoView;
      if (!panel || !isOneOf(panel, ["builder", "playground", "code"])) {
        throw new TypeError("Invalid workspace panel");
      }
      const panels = viewPanels(getView());
      if (panels.has(panel)) panels.delete(panel);
      else panels.add(panel);
      setView(workspaceView(panels));
    });
  }
}

export function isDemoFramework(value: string): value is DemoFramework {
  return isOneOf(value, ["vanilla", "vanilla-classic", "react", "vue"]);
}
