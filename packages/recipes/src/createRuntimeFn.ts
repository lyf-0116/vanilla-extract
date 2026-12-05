import type {
  PatternResult,
  RecipeClassNames,
  RuntimeFn,
  VariantGroups,
  VariantSelection,
} from './types';
import { mapValues, resolveVariantPriority } from './utils';

const shouldApplyCompound = <Variants extends VariantGroups>(
  compoundCheck: VariantSelection<Variants>,
  selections: VariantSelection<Variants>,
  defaultVariants: VariantSelection<Variants>,
) => {
  for (const key of Object.keys(compoundCheck)) {
    if (compoundCheck[key] !== (selections[key] ?? defaultVariants[key])) {
      return false;
    }
  }

  return true;
};

export const createRuntimeFn = <Variants extends VariantGroups>(
  config: PatternResult<Variants>,
): RuntimeFn<Variants> => {
  // Precedence table shared with the build-time `recipe` call. Older configs
  // (e.g. cached compiled output) do not carry these fields, in which case the
  // declaration order captured at runtime is used.
  const variantOrder =
    config.variantOrder ??
    (Object.keys(config.variantClassNames) as Array<keyof Variants>);
  const conflicts = config.conflicts ?? [];

  const variantPriority = resolveVariantPriority(variantOrder, conflicts);

  const runtimeFn: RuntimeFn<Variants> = (options) => {
    let className = config.defaultClassName;

    const selections: VariantSelection<Variants> = {
      ...config.defaultVariants,
      ...options,
    };

    // Variant groups that have an active selection.
    const activeGroups = new Set<keyof Variants>();

    for (const variantName of variantOrder) {
      const variantSelection =
        selections[variantName as string] ??
        config.defaultVariants[variantName as string];

      if (variantSelection != null) {
        activeGroups.add(variantName);
      }
    }

    // A conflict only matters when both sides are selected. In that case the
    // lower-precedence class is dropped entirely: theme class names are opaque
    // strings at build time, so conflicts cannot be resolved by reordering
    // their declarations.
    const suppressedGroups = new Set<keyof Variants>();

    for (const [lower, higher] of conflicts) {
      if (activeGroups.has(lower) && activeGroups.has(higher)) {
        suppressedGroups.add(lower);
      }
    }

    // Emit selected classes in precedence order so that the className string
    // mirrors the stylesheet order.
    for (const variantName of variantPriority) {
      if (!activeGroups.has(variantName) || suppressedGroups.has(variantName)) {
        continue;
      }

      const variantSelection =
        selections[variantName as string] ??
        config.defaultVariants[variantName as string];

      if (variantSelection != null) {
        let selection = variantSelection;

        if (typeof selection === 'boolean') {
          // @ts-expect-error
          selection = selection === true ? 'true' : 'false';
        }

        const selectionClassName =
          // @ts-expect-error
          config.variantClassNames[variantName][selection];

        if (selectionClassName) {
          className += ' ' + selectionClassName;
        }
      }
    }

    // Compounds always come last. They can carry declarations (e.g. media
    // queries) that must not be skipped when a conflicting variant class is
    // suppressed, and their styles are intended to override plain variants.
    for (const [compoundCheck, compoundClassName] of config.compoundVariants) {
      if (
        shouldApplyCompound(compoundCheck, selections, config.defaultVariants)
      ) {
        className += ' ' + compoundClassName;
      }
    }

    return className;
  };

  runtimeFn.variants = () => variantOrder as (keyof Variants)[];

  runtimeFn.classNames = {
    get base() {
      return config.defaultClassName.split(' ')[0];
    },

    get variants() {
      return mapValues(config.variantClassNames, (classNames) =>
        mapValues(classNames, (className) => className.split(' ')[0]),
      ) as RecipeClassNames<Variants>['variants'];
    },
  };

  return runtimeFn;
};
