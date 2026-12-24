import { requireElement, viewPanels, workspaceView } from "./demo.ts";
import type { DemoFramework, DemoScheme, DemoView, WorkspacePanel } from "./demo.ts";
import {
  bindWorkspaceSwitch,
  clearDemoLocalStorage,
  createSearchableSelector,
  isDemoFramework,
  mountDemoChrome,
  nextInterfaceScheme,
  renderSchemeToggle,
  updateWorkspaceButtons
} from "./demo-chrome.ts";
import type {
  DemoChrome,
  DemoFormAdapter,
  DemoPresetSummary,
  DemoSelectorHandle
} from "./demo-chrome.ts";
import {
  createDemoSettingsForm
} from "./demo-settings-form.ts";
import type { DemoSettingsFormHandle } from "./demo-settings-form.ts";

export interface DemoSettingsSurface {
  isOpen(): boolean;
  open(): void;
  close(): void;
  onScheme?(scheme: DemoScheme): void;
}

export interface DemoShellHandle<Options> {
  settingsButton: HTMLButtonElement;
  getBuilderOptions(): Options;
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
  showWorkspacePanel(panel: WorkspacePanel): void;
}

export interface DemoPreferencesState {
  demoScheme?: DemoScheme;
  view?: DemoView;
}

function overlayDrawerSurface(
  chrome: DemoChrome,
  settingsButton: HTMLButtonElement
): DemoSettingsSurface {
  return {
    isOpen: () => chrome.settingsDrawer.isOpen(),
    open() {
      chrome.settingsDrawer.open();
    },
    close() {
      chrome.settingsDrawer.close();
    },
    onScheme(scheme) {
      chrome.settingsDrawer.setColorScheme(scheme);
    }
  };
}

function createDemoSelectors(options: {
  adapter: DemoFormAdapter;
  frameworks: DemoPresetSummary[];
  getColorScheme: () => DemoScheme;
  afterMount?: (form: HTMLFormElement) => void;
  schemeEvent?: string;
}): Pick<DemoShellHandle<unknown>, "createSelector" | "createFrameworkSelector"> {
  const createSelector = (
    host: HTMLElement,
    label: string,
    field: string,
    catalog: DemoPresetSummary[],
    selectedId: string,
    onChange: (id: string) => void,
    onReset?: () => void
  ) => createSearchableSelector(
    options.adapter, host, label, field, catalog, selectedId,
    options.getColorScheme, onChange, onReset, options.afterMount, options.schemeEvent
  );
  return {
    createSelector(host, label, catalog, selectedId, onChange, onReset) {
      return createSelector(
        host, label, label.toLowerCase(), catalog, selectedId, onChange, onReset
      );
    },
    createFrameworkSelector(host, selectedId, onChange) {
      return createSelector(
        host, "Framework", "framework", options.frameworks, selectedId,
        (value) => {
          if (!isDemoFramework(value)) throw new TypeError("Invalid demo framework");
          onChange(value);
        }
      );
    }
  };
}

export function initializeDemoShell<Options>(options: {
  adapter: DemoFormAdapter;
  chrome: Parameters<typeof mountDemoChrome>[0];
  storagePrefix: string;
  schemeEvent: string;
  defaultsEvent: string;
  preferences: DemoPreferencesState;
  savePreferences: () => void;
  getSettingsFormValues: () => Record<string, unknown>;
  createSettingsConfig: (values: Record<string, unknown>) => unknown;
  applyColorPreset: (
    values: Record<string, unknown>,
    selected: string
  ) => Record<string, unknown>;
  rematchColorPreset: (values: Record<string, unknown>) => void;
  clearPresetOnThemeChange?: boolean;
  applySettingsChange: (values: Record<string, unknown>) => Record<string, unknown>;
  getBuilderOptions: () => Options;
  defaultsDetail: (values: Record<string, unknown>) => Record<string, unknown>;
  frameworks: DemoPresetSummary[];
  createSettingsSurface?: (
    chrome: DemoChrome,
    settingsButton: HTMLButtonElement
  ) => DemoSettingsSurface;
  selectorAfterMount?: (form: HTMLFormElement) => void;
  selectorSchemeEvent?: string;
}): DemoShellHandle<Options> {
  const preferences = options.preferences;
  let settingsForm: DemoSettingsFormHandle | undefined;
  const chrome = mountDemoChrome(options.chrome);
  const {
    header, settingsButton, workspaceSwitch, formHost, closeButton, schemeMedia
  } = chrome;
  const surface = options.createSettingsSurface?.(chrome, settingsButton)
    ?? overlayDrawerSurface(chrome, settingsButton);

  function applyInterfaceScheme(scheme: DemoScheme): void {
    preferences.demoScheme = scheme;
    document.documentElement.dataset.demoScheme = scheme;
    if (scheme === "auto") delete document.documentElement.dataset.builderScheme;
    else document.documentElement.dataset.builderScheme = scheme;
    renderSchemeToggle(header, scheme, schemeMedia);
    if (settingsForm) {
      settingsForm.form.dataset.jdfColorScheme = scheme;
      settingsForm.setValues(options.getSettingsFormValues());
    }
    document.dispatchEvent(new CustomEvent(options.schemeEvent, { detail: scheme }));
    surface.onScheme?.(scheme);
    options.savePreferences();
  }

  function dispatchDefaultsChange(): void {
    const formValues = options.getSettingsFormValues();
    document.dispatchEvent(new CustomEvent(options.defaultsEvent, {
      detail: options.defaultsDetail(formValues)
    }));
  }

  function updateWorkspaceView(view: DemoView): void {
    preferences.view = view;
    updateWorkspaceButtons(workspaceSwitch, view);
    options.savePreferences();
  }

  function closeSettings(): void {
    surface.close();
    settingsButton.focus({ preventScroll: true });
  }

  function openSettings(): void {
    surface.open();
    closeButton.focus();
  }

  function renderSettingsForm(): void {
    settingsForm?.destroy();
    settingsForm = createDemoSettingsForm({
      adapter: options.adapter,
      host: formHost,
      initialValues: options.getSettingsFormValues(),
      colorScheme: preferences.demoScheme ?? "auto",
      createConfig: options.createSettingsConfig,
      onChange: options.applySettingsChange,
      applyColorPreset: options.applyColorPreset,
      rematchColorPreset: options.rematchColorPreset,
      ...(options.clearPresetOnThemeChange ? { clearPresetOnThemeChange: true } : {})
    });
  }

  applyInterfaceScheme(preferences.demoScheme ?? "auto");
  schemeMedia.addEventListener("change", () => {
    if (preferences.demoScheme === "auto") {
      renderSchemeToggle(header, "auto", schemeMedia);
      settingsForm?.setValues(options.getSettingsFormValues());
      dispatchDefaultsChange();
    }
  });
  renderSettingsForm();

  requireElement(header.querySelector<HTMLButtonElement>("[data-demo-scheme-toggle]"))
    .addEventListener("click", () => {
      applyInterfaceScheme(nextInterfaceScheme(preferences.demoScheme ?? "auto", schemeMedia));
    });
  requireElement(header.querySelector<HTMLButtonElement>("[data-demo-storage-clear]"))
    .addEventListener("click", () => {
      clearDemoLocalStorage(options.storagePrefix);
      location.reload();
    });
  bindWorkspaceSwitch(
    workspaceSwitch,
    () => preferences.view ?? "playground",
    updateWorkspaceView
  );
  settingsButton.addEventListener("click", () => {
    if (surface.isOpen()) closeSettings();
    else openSettings();
  });
  closeButton.addEventListener("click", closeSettings);

  const hasBuilder = document.querySelector("#builder") !== null;
  workspaceSwitch.hidden = !hasBuilder;
  if (hasBuilder) updateWorkspaceView(preferences.view ?? "playground");
  else document.documentElement.dataset.demoView = preferences.view ?? "playground";

  const selectors = createDemoSelectors({
    adapter: options.adapter,
    frameworks: options.frameworks,
    getColorScheme: () => preferences.demoScheme ?? "auto",
    ...(options.selectorAfterMount ? { afterMount: options.selectorAfterMount } : {}),
    ...(options.selectorSchemeEvent ? { schemeEvent: options.selectorSchemeEvent } : {})
  });

  return {
    settingsButton,
    getBuilderOptions: options.getBuilderOptions,
    createSelector: selectors.createSelector,
    createFrameworkSelector: selectors.createFrameworkSelector,
    setWorkspaceEnabled(enabled) {
      workspaceSwitch.hidden = !enabled;
    },
    showWorkspacePanel(panel) {
      const panels = viewPanels(preferences.view ?? "playground");
      panels.add(panel);
      updateWorkspaceView(workspaceView(panels));
    }
  };
}
