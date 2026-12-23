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
  });
});
