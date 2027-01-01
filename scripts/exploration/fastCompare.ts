/**
 * Mask ids are compared by locale thousands of times per player, which took most of the run.
 * This remembers the answers in the simulation's own process, and changes none of them.
 */
export function rememberComparisons() {
  const compare = String.prototype.localeCompare as (this: string, ...args: unknown[]) => number;
  const known = new Map<string, Map<string, number>>();
  String.prototype.localeCompare = function remembered(this: string, that: string, ...rest: unknown[]) {
    const options = rest[1] as Intl.CollatorOptions | undefined;
    // Only the comparison in lib/maskOrder.ts.
    if (rest[0] !== undefined || !options?.numeric) return compare.call(this, that, ...rest);
    const own = String(this);
    const answers = known.get(own) ?? new Map<string, number>();
    if (answers.size === 0) known.set(own, answers);
    const answer = answers.get(that) ?? compare.call(own, that, ...rest);
    answers.set(that, answer);
    return answer;
  };
}
