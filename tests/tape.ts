/** Random numbers in this order. Asking for one more is an error, and `left` holds the unused ones. */
export function tape(...values: number[]) {
  const left = [...values];
  const rand = () => {
    const next = left.shift();
    if (next === undefined) throw new Error("Drew more often than expected");
    return next;
  };
  return { rand, left };
}
