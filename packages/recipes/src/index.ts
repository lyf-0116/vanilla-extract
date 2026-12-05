import { addRecipe } from '@vanilla-extract/css/recipe';
import { style, styleVariants } from '@vanilla-extract/css';
import type { ComplexStyleRule } from '@vanilla-extract/css';

import { createRuntimeFn } from './createRuntimeFn';
import type {
  PatternOptions,
  PatternResult,
  RuntimeFn,
  VariantGroups,
  VariantSelection,
} from './types';
import { resolveVariantPriority } from './utils';

export type { RecipeVariants, RuntimeFn } from './types';

export function recipe<Variants extends VariantGroups>(
  options: PatternOptions<Variants>,
  debugId?: string,
): RuntimeFn<Variants> {
  const {
    variants = {} as Variants,
    conflicts = [],
    defaultVariants = {},
    compoundVariants = [],
    base,
  } = options;

  // Capture the variant groups once, up front. Note that plain objects cannot
  // preserve textual declaration order for integer-like keys: `for...in` and
  // `Object.keys` always enumerate those first, in ascending numeric order.
  // The explicit `conflicts` table is therefore the only reliable way to pin
  // precedence across integer-like and string keys.
  const variantOrder = Object.keys(variants) as Array<keyof Variants>;

  if (process.env.NODE_ENV !== 'production') {
    for (const conflict of conflicts) {
      const [lower, higher] = conflict;

      if (lower === higher) {
        throw new Error(
          `Invalid conflict in recipe${
            debugId ? ` "${debugId}"` : ''
          }: a variant group cannot conflict with itself ("${String(lower)}").`,
        );
      }

      for (const variantName of conflict) {
        if (!(variantName in variants)) {
          throw new Error(
            `Invalid conflict in recipe${
              debugId ? ` "${debugId}"` : ''
            }: unknown variant group "${String(variantName)}".`,
          );
        }
      }
    }
  }

  // Build the explicit precedence table. Each conflict declares that its
  // second variant group wins over its first one. Groups not mentioned in a
  // conflict keep their declaration order.
  const variantPriority = resolveVariantPriority(variantOrder, conflicts);

  let defaultClassName;

  if (!base || typeof base === 'string') {
    const baseClassName = style({});
    defaultClassName = base ? `${baseClassName} ${base}` : baseClassName;
  } else {
    defaultClassName = style(base, debugId);
  }

  // Emit classes in precedence order so the generated stylesheet follows the
  // same table the runtime uses. `styleVariants` appends CSS in iteration
  // order, so later (higher-precedence) groups naturally come later in the
  // stylesheet and win equal-specificity conflicts.
  const variantClassNames = {} as PatternResult<Variants>['variantClassNames'];

  for (const variantGroupName of variantPriority) {
    const variantGroup = variants[variantGroupName];

    const classNames: Record<string, string> = styleVariants(
      variantGroup,
      (styleRule) =>
        (typeof styleRule === 'string'
          ? [styleRule]
          : styleRule) as ComplexStyleRule,
      debugId
        ? `${debugId}_${String(variantGroupName)}`
        : String(variantGroupName),
    );

    // @ts-expect-error — generic variant keys cannot be narrowed per group
    variantClassNames[variantGroupName] = classNames;
  }

  const compounds: Array<[VariantSelection<Variants>, string]> = [];

  for (const { style: theStyle, variants } of compoundVariants) {
    compounds.push([
      variants,
      typeof theStyle === 'string'
        ? theStyle
        : style(theStyle, `${debugId}_compound_${compounds.length}`),
    ]);
  }

  const config: PatternResult<Variants> = {
    defaultClassName,
    variantClassNames,
    variantOrder,
    conflicts,
    defaultVariants,
    compoundVariants: compounds,
  };

  return addRecipe(createRuntimeFn(config), {
    importPath: '@vanilla-extract/recipes/createRuntimeFn',
    importName: 'createRuntimeFn',
    // @ts-expect-error
    args: [config],
  });
}
