const fraction = (value: number) => value - Math.floor(value);

/**
 * Where a released letter's star sits, as fractions of the viewport. The steps
 * keep any number of stars apart, between the header and the closing words.
 */
export const starPlace = (index: number) => ({
  x: 0.16 + 0.68 * fraction(0.38 + index * 0.618),
  y: 0.15 + 0.17 * fraction(0.3 + index * 0.755),
});
