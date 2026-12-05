export function mapValues<Input extends Record<string, any>, OutputValue>(
  input: Input,
  fn: (value: Input[keyof Input], key: keyof Input) => OutputValue,
): Record<keyof Input, OutputValue> {
  const result: any = {};

  for (const key in input) {
    result[key] = fn(input[key], key);
  }

  return result;
}

/**
 * Build the explicit precedence table for variant groups.
 *
 * Each conflict `[lower, higher]` declares that `higher` wins over `lower`.
 * Groups not involved in a conflict keep their input order. Because the
 * ordering comes from explicit conflict entries rather than object
 * enumeration, it is unaffected by `for...in` moving integer-like keys first.
 */
export function resolveVariantPriority<
  VariantName extends string | number | symbol,
>(
  variantOrder: Array<VariantName>,
  conflicts: Array<[VariantName, VariantName]>,
): Array<VariantName> {
  const variantPriority = [...variantOrder];

  for (const [lower, higher] of conflicts) {
    const lowerIndex = variantPriority.indexOf(lower);
    const higherIndex = variantPriority.indexOf(higher);

    if (lowerIndex > higherIndex) {
      variantPriority.splice(lowerIndex, 1);
      variantPriority.splice(higherIndex, 0, lower);
    }
  }

  return variantPriority;
}
