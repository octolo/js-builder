import { expect, test } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const fixture = pathToFileURL(
  resolve(dirname(fileURLToPath(import.meta.url)), "fixture.html")
).href;

test.beforeEach(async ({ page }) => {
  await page.goto(fixture);
});

test("browser bundle reads the form and matches appearance presets", async ({ page }) => {
  const result = await page.evaluate(() => {
    const form = window.JSBuilder.query(document, "#demo");
    return {
      theme: window.JSBuilder.formInput(form, "theme.value").value,
      scheme: window.JSBuilder.formSelect(form, "scheme").value,
      field: window.JSBuilder.fieldName("theme.value"),
      preset: window.JSBuilder.matchAppearanceColorPreset({
        theme: "glass",
        radius: "12px",
        primaryColor: "#ffffff",
        secondaryColor: "#1c1917"
      }),
      href: window.JSBuilder.sanitizeHref("javascript:alert(1)")
    };
  });

  expect(result).toEqual({
    theme: "glass",
    scheme: "dark",
    field: "theme",
    preset: "frosted",
    href: null
  });
});
