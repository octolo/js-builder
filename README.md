# @octolo/js-builder

Primitives partagées par les builders de formulaire et d’overlay.

Cette lib porte ce que les deux éditeurs recopient déjà :

- presets d’apparence Frosted, Midnight, Ocean, Rose, Ink, Citrus
- calcul de palette primaire / secondaire
- helpers DOM pour lire un formulaire d’édition

Le chrome complet des démos (Builder / Playground / Code) reste pour
l’instant dans chaque produit. Les builders produit gardent leurs nœuds
métier : champs d’un côté, items d’overlay de l’autre.

```js
import {
  appearanceColorPresets,
  createSurfacePalette,
  matchAppearanceColorPreset
} from "@octolo/js-builder";
```

`js-builder` dépend de `@octolo/js-ui`. Il ne dépend ni de
`js-dynamic-form`, ni de `js-overlay`.

## Commandes

```bash
npm install
npm test
npm run typecheck
npm run build
```
