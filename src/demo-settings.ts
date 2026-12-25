import {
  appearanceColorPresets
} from "./appearance-presets.ts";
import {
  automaticPickerSwatch
} from "./demo-chrome.ts";

export function clearedDemoColorPresetValues(
  values: Record<string, unknown>
): Record<string, unknown> {
  return {
    ...values,
    colorPreset: "",
    primaryColorEnabled: false,
    secondaryColorEnabled: false
  };
}

export function demoSettingsColorField(
  name: string,
  label: string,
  values: Record<string, unknown>
): Record<string, unknown> {
  const enabled = values[`${name}Enabled`] === true;
  const value = enabled ? values[name] : values[`${name}Default`];
  return {
    type: "field",
    inputType: "color",
    class: enabled
      ? "demo-settings-color"
      : "demo-settings-color demo-settings-color-unset",
    name,
    label,
    value: typeof value === "string" ? value : automaticPickerSwatch
  };
}

export function createDemoSettingsFormConfig(
  values: Record<string, unknown>,
  extraFields: unknown[] = []
): { name: string; fields: unknown[] } {
  return {
    name: "Global appearance",
    fields: [
      {
        type: "fieldset",
        legend: "Preset",
        fields: [
          {
            type: "field",
            inputType: "select",
            class: "demo-settings-color-preset",
            name: "colorPreset",
            label: "Preset",
            value: typeof values.colorPreset === "string" ? values.colorPreset : "",
            services: [{
              type: "checkbox",
              name: "resetPreset",
              title: "Reset preset",
              position: "left",
              stateIcons: {
                false: { text: "↻" },
                true: { text: "↻" }
              }
            }],
            options: [
              { value: "", label: "Custom / none" },
              ...appearanceColorPresets.map((preset) => ({
                value: preset.id,
                label: preset.title
              }))
            ]
          }
        ]
      },
      {
        type: "fieldset",
        legend: "Colors",
        fields: [
          {
            type: "row",
            class: "demo-settings-colors",
            fields: [
              demoSettingsColorField("primaryColor", "Primary", values),
              demoSettingsColorField("secondaryColor", "Secondary", values)
            ]
          }
        ]
      },
      {
        type: "fieldset",
        legend: "Appearance",
        fields: [
          {
            type: "row",
            class: "demo-settings-dimensions",
            fields: [
              {
                type: "field",
                inputType: "select",
                name: "theme",
                label: "Theme",
                value: typeof values.theme === "string" ? values.theme : "default",
                options: [
                  { value: "none", label: "No theme" },
                  { value: "default", label: "Default" },
                  { value: "glass", label: "Glass" },
                  { value: "octolo", label: "Octolo" }
                ]
              },
              {
                type: "field",
                inputType: "select",
                name: "size",
                label: "Size",
                value: typeof values.size === "string" ? values.size : "normal",
                options: [
                  { value: "small", label: "Small" },
                  { value: "normal", label: "Normal" },
                  { value: "large", label: "Large" }
                ]
              },
              {
                type: "field",
                inputType: "number",
                name: "radius",
                label: "Radius (px)",
                min: 0,
                step: 1,
                placeholder: "Theme default",
                value: typeof values.radius === "number" ? values.radius : ""
              },
              {
                type: "field",
                inputType: "number",
                name: "borderWidth",
                label: "Border (px)",
                min: 0,
                step: 1,
                placeholder: "Theme default",
                value: typeof values.borderWidth === "number" ? values.borderWidth : ""
              }
            ]
          }
        ]
      },
      ...extraFields
    ]
  };
}
