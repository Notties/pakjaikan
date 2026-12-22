/**
 * Where text was added between two versions of a letter. An empty range means
 * that nothing was. Only positions are returned.
 */
export function insertedRange(
  before: string,
  after: string,
): [from: number, to: number] {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let end = 0;
  while (
    end < shorter - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end++;
  return [start, after.length - end];
}
