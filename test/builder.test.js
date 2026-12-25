import assert from "node:assert/strict";
import { describe, it } from "node:test";

const api = await import("../dist/index.js");

describe("js-builder", () => {
  it("matches shared appearance presets", () => {
    assert.equal(
      api.matchAppearanceColorPreset({
        theme: "glass",
        radius: "12px",
        primaryColor: "#ffffff",
        secondaryColor: "#1c1917"
      }),
      "frosted"
    );
    assert.equal(api.appearanceColorPreset("citrus")?.primaryColor, "#fff0dd");
    assert.equal(api.appearanceColorPreset("octolo")?.theme, "octolo");
    assert.equal(api.appearanceColorPreset("octolo")?.primaryColor, "#69dfa4");
    assert.equal(api.appearanceColorPreset("octolo")?.secondaryColor, "#273583");
    assert.equal(api.appearanceColorPreset("octolo-primary")?.theme, "octolo");
    assert.equal(api.appearanceColorPreset("octolo-primary")?.secondaryColor, "#145233");
    assert.equal(api.appearanceColorPreset("octolo-secondary")?.theme, "octolo");
    assert.equal(api.appearanceColorPreset("octolo-secondary")?.primaryColor, "#f5f6fb");
  });

  it("re-exports palette helpers from js-ui", () => {
    assert.deepEqual(api.readHexColor("#fff"), [255, 255, 255]);
    assert.equal(api.toHex([9, 105, 218]), "#0969da");
  });

  it("shares demo shell helpers", () => {
    assert.equal(api.fieldName("theme.value"), "theme");
    assert.equal(api.isHexColor("#fff"), true);
    assert.deepEqual(api.flattenFormValues({ theme: { value: "glass" } }), { theme: "glass" });
    assert.deepEqual([...api.viewPanels("builder-code")], ["builder", "code"]);
    assert.equal(api.workspaceView(new Set(["playground", "code"])), "playground-code");
    assert.equal(api.sanitizeHref("javascript:alert(1)"), null);
    assert.equal(api.safeHref("javascript:alert(1)"), "");
    assert.equal(api.safeHref("https://example.com"), "https://example.com");
    assert.equal(api.normalizeColorScheme("nope"), "auto");
    assert.equal(
      api.createDemoSettingsFormConfig({ theme: "glass" }).fields.length,
      3
    );
    assert.deepEqual(
      api.clearedDemoColorPresetValues({ colorPreset: "frosted", theme: "glass" }),
      {
        colorPreset: "",
        theme: "glass",
        primaryColorEnabled: false,
        secondaryColorEnabled: false
      }
    );
    assert.equal(api.automaticPickerSwatch, "#cbd5e1");
    assert.equal(api.demoFrameworks("JSOverlay", "overlay")[1].id, "vanilla-classic");
    assert.equal(api.validatePresetRecords([{
      id: "one",
      title: "One",
      description: "Desc",
      category: "Cat"
    }])[0].id, "one");
    assert.match(
      api.createClassicDocument({
        title: "Demo",
        stylesheets: ["./style.css"],
        scripts: ["./app.js"],
        inlineScript: "console.log(1)"
      }),
      /<div id="app"><\/div>/
    );
  });
});
