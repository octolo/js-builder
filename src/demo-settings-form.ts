import { fieldName, isRecord } from "./demo.ts";
import type { DemoScheme } from "./demo.ts";
import {
  consumeResetPreset,
  flattenAdapterValues,
  setSettingsFormValues
} from "./demo-chrome.ts";
import type { DemoFormAdapter } from "./demo-chrome.ts";

export interface DemoSettingsFormHandle {
  readonly form: HTMLFormElement;
  setValues(values: Record<string, unknown>): void;
  destroy(): void;
}

export function createDemoSettingsForm(options: {
  adapter: DemoFormAdapter;
  host: HTMLElement;
  initialValues: Record<string, unknown>;
  colorScheme: DemoScheme;
  createConfig: (values: Record<string, unknown>) => unknown;
  onChange: (values: Record<string, unknown>) => Record<string, unknown>;
  applyColorPreset: (
    values: Record<string, unknown>,
    selected: string
  ) => Record<string, unknown>;
  rematchColorPreset: (values: Record<string, unknown>) => void;
  clearPresetOnThemeChange?: boolean;
}): DemoSettingsFormHandle {
  let values = options.initialValues;
  const form = options.adapter.renderForm(
    options.host,
    options.createConfig(values),
    { colorScheme: options.colorScheme }
  );
  form.classList.add("demo-settings-form-content");
  const setValues = (next: Record<string, unknown>) => {
    values = next;
    setSettingsFormValues(form, values);
  };
  setSettingsFormValues(form, values);

  const resetPalette = () => {
    setValues(options.onChange({
      ...values,
      colorPreset: "",
      primaryColorEnabled: false,
      secondaryColorEnabled: false
    }));
  };

  const applySettingsChange = (event: Event) => {
    if (!form.reportValidity()) return;
    const next = { ...values, ...flattenAdapterValues(options.adapter.readForm(form)) };
    const target = event.target;
    if (target instanceof HTMLSelectElement && fieldName(target.name) === "colorPreset") {
      setValues(options.onChange(options.applyColorPreset(next, target.value)));
      return;
    }
    if (
      options.clearPresetOnThemeChange &&
      target instanceof HTMLSelectElement &&
      fieldName(target.name) === "theme"
    ) {
      next.colorPreset = "";
    }
    if (target instanceof HTMLInputElement && target.type === "color") {
      next[`${fieldName(target.name)}Enabled`] = true;
    }
    options.rematchColorPreset(next);
    setValues(options.onChange(next));
  };

  const handleChange = (event: Event) => {
    if (consumeResetPreset(event.target)) {
      resetPalette();
      return;
    }
    applySettingsChange(event);
  };
  const handleReset = (event: Event) => {
    if (!(event instanceof CustomEvent) || !isRecord(event.detail) ||
      event.detail.action !== "resetPreset") return;
    resetPalette();
  };
  options.host.addEventListener("change", handleChange, true);
  options.host.addEventListener("jdf-service-action", handleReset);
  setValues(values);
  return {
    form,
    setValues,
    destroy() {
      options.host.removeEventListener("change", handleChange, true);
      options.host.removeEventListener("jdf-service-action", handleReset);
      options.adapter.destroyForm(form);
    }
  };
}
