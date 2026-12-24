import type { DemoFramework } from "./demo.ts";
import type { DemoPresetSummary, DemoSelectorHandle } from "./demo-chrome.ts";
import {
  decodeHash,
  mountDemoPage,
  showInitializationError,
  wrapWorkspacePanel
} from "./demo-page.ts";
import type { DemoCodeSource } from "./demo-page.ts";

export interface DemoPresetHosts {
  builderRoot: HTMLElement;
  rendererRoot: HTMLElement;
  codePanel: HTMLElement;
  code: HTMLElement;
  presetSelectHost: HTMLElement;
}

export interface DemoPresetShell {
  settingsButton: HTMLButtonElement;
  createSelector(
    host: HTMLElement,
    label: string,
    options: DemoPresetSummary[],
    selectedId: string,
    onChange: (id: string) => void,
    onReset?: () => void
  ): DemoSelectorHandle;
  createFrameworkSelector(
    host: HTMLElement,
    selectedId: DemoFramework,
    onChange: (framework: DemoFramework) => void
  ): DemoSelectorHandle;
  setWorkspaceEnabled(enabled: boolean): void;
}

function requireHost(selector: string): HTMLElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new TypeError("Missing preset browser elements");
  }
  return found;
}

function unwrapPanel(root: HTMLElement, className: string): void {
  const wrapper = root.closest(className);
  if (wrapper) wrapper.replaceWith(root);
}

function presetSummary<Preset>(
  preset: Preset,
  presetId: (preset: Preset) => string,
  presetTitle: (preset: Preset) => string
): DemoPresetSummary {
  const record = preset as Record<string, unknown>;
  return {
    id: presetId(preset),
    title: presetTitle(preset),
    description: typeof record.description === "string" ? record.description : "",
    category: typeof record.category === "string" ? record.category : ""
  };
}

export function initializePresetPage<Preset>(options: {
  demoShell: DemoPresetShell;
  presets: Preset[];
  productName: string;
  defaultPresetId: string;
  sources?: DemoCodeSource[];
  kindOf(preset: Preset): string;
  components: DemoPresetSummary[];
  presetsFor(kind: string): Preset[] | undefined;
  presetId(preset: Preset): string;
  presetTitle(preset: Preset): string;
  findPreset(id: string): Preset | undefined;
  resolvePresetId?: (id: string) => string;
  initialCode?: (preset: Preset) => string;
  bindSourceSwitch(panel: HTMLElement): void;
  clearWorkspace(): void;
  renderPreset(
    preset: Preset,
    reset: boolean,
    hosts: DemoPresetHosts,
    refreshFramework: (write: () => void) => void
  ): void | Promise<void>;
  onFrameworkChange(
    framework: DemoFramework,
    refresh: () => void
  ): void | Promise<void>;
  extraInit?(state: { currentPreset(): Preset | undefined }): void;
}): void {
  mountDemoPage(options.sources);
  const componentSelectHost = requireHost(".demo-component-select-host");
  const presetSelectHost = document.createElement("div");
  presetSelectHost.className = "demo-preset-select-host demo-workspace-panel-title";
  const frameworkSelectHost = requireHost(".demo-framework-select-host");
  const builderRoot = requireHost("#builder");
  const rendererRoot = requireHost("#preset-renderer");
  const codePanel = requireHost("#demo-code-panel");
  const code = requireHost("#demo-code");
  options.bindSourceSwitch(codePanel);

  const selectedPresets = new Map<string, string>();
  let presetSelector: DemoSelectorHandle | undefined;
  let presetComponent: string | undefined;
  let selectedId = "";
  let selectedFramework: DemoFramework = "vanilla";
  let currentPreset: Preset | undefined;
  let refreshFrameworkSelection = () => {};
  const hosts: DemoPresetHosts = {
    builderRoot, rendererRoot, codePanel, code, presetSelectHost
  };

  function resolveId(id: string): string {
    return options.resolvePresetId?.(id) ?? id;
  }

  function clearPreset(): void {
    refreshFrameworkSelection = () => {};
    options.clearWorkspace();
    presetSelectHost.remove();
    unwrapPanel(rendererRoot, ".demo-playground-panel");
    unwrapPanel(builderRoot, ".demo-builder-panel");
    builderRoot.replaceChildren();
    rendererRoot.replaceChildren();
    codePanel.hidden = true;
    code.textContent = "";
    document.body.removeAttribute("data-demo-preset-kind");
    options.demoShell.setWorkspaceEnabled(false);
  }

  function syncSelection(preset: Preset): void {
    const component = options.kindOf(preset);
    componentSelector.setValue(component);
    selectedPresets.set(component, options.presetId(preset));
    if (!presetSelector || presetComponent !== component) {
      presetSelector?.destroy();
      presetSelector = options.demoShell.createSelector(
        presetSelectHost,
        "Preset",
        (options.presetsFor(component) ?? []).map((entry) =>
          presetSummary(entry, options.presetId, options.presetTitle)
        ),
        options.presetId(preset),
        selectPreset,
        () => selectPreset(selectedId, true)
      );
      presetComponent = component;
    } else {
      presetSelector.setValue(options.presetId(preset));
    }
    selectedId = options.presetId(preset);
    document.title = `${options.presetTitle(preset)} — ${options.productName}`;
    document.body.dataset.demoPreset = options.presetId(preset);
    if (options.initialCode) code.textContent = options.initialCode(preset);
    history.replaceState(null, "", `#${options.presetId(preset)}`);
  }

  async function renderPreset(preset: Preset, reset = false): Promise<void> {
    clearPreset();
    currentPreset = preset;
    syncSelection(preset);
    document.body.dataset.demoPresetKind = options.kindOf(preset);
    options.demoShell.setWorkspaceEnabled(true);
    builderRoot.hidden = false;
    rendererRoot.hidden = false;
    codePanel.hidden = false;
    const editor = document.createElement("div");
    editor.className = "demo-mixed-editor";
    builderRoot.append(editor);
    wrapWorkspacePanel(editor, "demo-builder-panel", presetSelectHost);
    wrapWorkspacePanel(rendererRoot, "demo-playground-panel", "Playground");
    await options.renderPreset(preset, reset, hosts, (write) => {
      refreshFrameworkSelection = write;
    });
  }

  function selectPreset(id: string, reset = false): void {
    const resolvedId = resolveId(id);
    const preset = options.findPreset(resolvedId);
    if (!preset) throw new TypeError(`Unknown preset: ${id}`);
    void renderPreset(preset, reset).catch(showInitializationError);
  }

  function selectComponent(id: string): void {
    const catalog = options.presetsFor(id);
    if (!catalog?.length) throw new TypeError(`Unknown component: ${id}`);
    const previousId = selectedPresets.get(id);
    const preset = catalog.find((entry) => options.presetId(entry) === previousId)
      ?? catalog[0];
    if (!preset) throw new TypeError(`Unknown component: ${id}`);
    selectPreset(options.presetId(preset));
  }

  const requestedId = resolveId(decodeHash());
  const initialPreset = options.findPreset(requestedId)
    ?? options.findPreset(options.defaultPresetId)
    ?? options.presets[0];
  if (!initialPreset) throw new TypeError("Preset catalog is empty");
  selectedId = options.presetId(initialPreset);
  const componentSelector = options.demoShell.createSelector(
    componentSelectHost,
    "Component",
    options.components,
    options.kindOf(initialPreset),
    selectComponent
  );
  options.demoShell.createFrameworkSelector(
    frameworkSelectHost,
    selectedFramework,
    (framework) => {
      selectedFramework = framework;
      void Promise.resolve(options.onFrameworkChange(framework, () => {
        if (selectedFramework === framework) refreshFrameworkSelection();
      })).catch((error) => {
        if (selectedFramework === framework) showInitializationError(error);
      });
    }
  );
  window.addEventListener("hashchange", () => {
    const hashId = decodeHash();
    if (hashId && hashId !== selectedId) selectPreset(hashId);
  });
  options.extraInit?.({ currentPreset: () => currentPreset });
  void renderPreset(initialPreset).then(() => {
    document.documentElement.dataset.demoReady = "true";
  }).catch(showInitializationError);
}

export function bootDemoPage(options: {
  sources?: DemoCodeSource[];
  missingDemoMessage?: string;
  getDemo?: () => { initializeDemoShell(): unknown } | undefined;
  initializeDemoShell?: () => unknown;
  catalog: unknown;
  validatePresets: (value: unknown) => unknown;
  initializePresetPage: (demoShell: unknown, presets: unknown) => void;
}): void {
  mountDemoPage(options.sources);
  try {
    const shell = options.initializeDemoShell
      ? options.initializeDemoShell()
      : (() => {
        const demo = options.getDemo?.();
        if (!demo) throw new TypeError(options.missingDemoMessage ?? "Missing demo shell bundle");
        return demo.initializeDemoShell();
      })();
    options.initializePresetPage(shell, options.validatePresets(options.catalog));
  } catch (error) {
    showInitializationError(error);
  }
}
