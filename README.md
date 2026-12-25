# @octolo/js-builder

Primitives partagées par les builders de formulaire et d’overlay.

Cette lib porte ce que les deux éditeurs recopient déjà :

- presets d’apparence Frosted, Midnight, Ocean, Rose, Ink, Citrus
- calcul de palette primaire / secondaire
- helpers DOM pour lire un formulaire d’édition
- chrome, settings, boot et CSS des pages de démo

Les builders produit gardent leurs nœuds métier : champs d’un côté,
items d’overlay de l’autre. Les préfixes CSS et les thèmes runtime
restent aussi locaux.

```js
import {
  appearanceColorPresets,
  createSurfacePalette,
  matchAppearanceColorPreset
} from "@octolo/js-builder";
```

`js-builder` dépend de `@octolo/js-ui` et de `@octolo/js-overlay` pour le
drawer des pages de démo. Il ne dépend pas de `js-dynamic-form`.

## Commandes

```bash
npm install
npm test
npm run test:browser
npm run typecheck
npm run build
npm run audit
```

## Publication

La publication passe par GitHub Actions et npm trusted publishing.
Configure le Trusted Publisher du paquet `@octolo/js-builder` :

- Organization: `octolo`
- Repository: `js-builder`
- Workflow filename: `publish.yml`
- Allow direct `npm publish`

La version de `package.json` doit correspondre au tag. Une version déjà
présente sur npm ne peut pas être republiée.

```bash
git tag v0.1.3
git push origin v0.1.3
```
