# @octolo/js-builder

Shared primitives for the form and overlay builders.

This library owns what both editors already share:

- Frosted, Midnight, Ocean, Rose, Ink, and Citrus appearance presets
- primary / secondary palette generation
- DOM helpers for reading an editor form
- chrome, settings, boot, and CSS for demo pages

Product builders keep their own domain nodes: fields on one side, overlay
items on the other. CSS prefixes and runtime themes also stay local.

```js
import {
  appearanceColorPresets,
  createSurfacePalette,
  matchAppearanceColorPreset
} from "@octolo/js-builder";
```

`js-builder` depends on `@octolo/js-ui` and `@octolo/js-overlay` for the
demo-page drawer. It does not depend on `js-dynamic-form`.

## Commands

```bash
npm install
npm test
npm run test:browser
npm run typecheck
npm run build
npm run audit
```

## Publishing

Publishing uses GitHub Actions and npm trusted publishing.
Configure the Trusted Publisher for `@octolo/js-builder`:

- Organization: `octolo`
- Repository: `js-builder`
- Workflow filename: `publish.yml`
- Allow direct `npm publish`

The `package.json` version must match the tag. A version already on npm
cannot be published again.

```bash
git tag v0.1.3
git push origin v0.1.3
```
