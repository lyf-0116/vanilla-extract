import { recipe } from '@vanilla-extract/recipes';

export const basic = recipe({
  base: {},

  variants: {
    spaceWithDefault: {
      small: {},
      large: {},
    },
    spaceWithoutDefault: {
      small: {},
      large: {},
    },
    color: {
      red: {},
      blue: {},
    },
    rounded: {
      true: { borderRadius: 999 },
    },
  },

  defaultVariants: {
    spaceWithDefault: 'small',
  },

  compoundVariants: [
    {
      variants: { color: 'red', spaceWithDefault: 'small' },
      style: {},
    },
  ],
});

export const empty = recipe({});

export const definedStringBase = recipe({
  base: 'definedStringBase',
  variants: {
    variant: {
      simple: 'simple-one',
    },
  },
});

export const definedStringBaseArray = recipe({
  base: ['definedStringBaseInArray_1', 'definedStringBaseInArray_2'],
  variants: {
    variant: {
      simple: ['simple-one', 'simple-two'],
    },
  },
});

// Both groups set `background` and `color`. The conflict is registered
// explicitly, so `tone` wins regardless of the variant groups' declaration
// order or the order of keys passed at the call site.
export const conflicting = recipe({
  base: { padding: 4 },
  variants: {
    size: {
      lg: { background: 'navy', color: 'white', fontSize: 24 },
      sm: { background: 'gray', color: 'black', fontSize: 12 },
    },
    tone: {
      danger: { background: 'red', color: 'white' },
      neutral: { background: 'white', color: 'black' },
    },
  },
  conflicts: [['size', 'tone']],
});

// Same conflict, but declared in reverse so the precedence table has to move
// the losing group ahead of the winner.
export const conflictingReversed = recipe({
  variants: {
    tone: {
      danger: { background: 'red', color: 'white' },
    },
    size: {
      lg: { background: 'navy', color: 'white', fontSize: 24 },
    },
  },
  conflicts: [['size', 'tone']],
});

// Integer-like variant group keys are always enumerated first (and in numeric
// order) by `for...in`/`Object.keys`, regardless of declaration order. The
// conflict table must still win: `named` is suppressed even though it was
// declared before the integer-like groups.
export const numericKeys = recipe({
  variants: {
    named: { a: { color: 'red' } },
    '1': { a: { color: 'green' } },
    '2': { a: { color: 'blue' } },
  },
  conflicts: [['named', '2']],
});
