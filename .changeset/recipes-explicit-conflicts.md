---
'@vanilla-extract/recipes': minor
---

Add an explicit `conflicts` option to `recipe`. Variant groups registered as a conflict pair follow a shared precedence table at build time and runtime: the second group's classes are emitted later in the stylesheet and, when both groups are selected, the first group's class is omitted from the generated class name. This makes overrides deterministic when variant values are opaque theme class names whose declarations cannot be inspected at build time. Variant class names exposed through `recipe.classNames` are unchanged.
