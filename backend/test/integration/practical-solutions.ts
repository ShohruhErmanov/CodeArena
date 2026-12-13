/** Trusted test submissions for the existing Docker runner. These never run in the API. */
export const solutions: Record<string, string> = {
  readConfig: `function readConfig(env) {
    const raw = (env.PORT ?? "3000").trim();
    const port = Number(raw);
    const debug = (env.DEBUG ?? "false").trim().toLowerCase();
    if (!/^[0-9]+$/.test(raw) || port < 1 || port > 65535) return null;
    if (debug !== "true" && debug !== "false") return null;
    return { port, debug: debug === "true" };
  }`,
  groupBy: `function groupBy(items, key) {
    const out = Object.create(null);
    for (const item of items) (out[item[key]] ??= []).push(item);
    return out;
  }`,
  latest: `function latest(events) {
    const current = new Map();
    for (const event of events) {
      if (!current.has(event[0]) || event[1] >= current.get(event[0])[1]) current.set(event[0], event);
    }
    return [...current.values()];
  }`,
  expand: `function expand(defs, key, path = []) {
    if (path.includes(key) || !Object.hasOwn(defs, key)) return null;
    const parts = defs[key].map(t => Array.isArray(t) ? expand(defs, t[0], [...path, key]) : t);
    return parts.includes(null) ? null : parts.join("");
  }`,
  isBalanced: `function isBalanced(text) {
    const stack = [];
    for (const ch of text) {
      const i = "([{".indexOf(ch);
      if (i !== -1) stack.push(")]}"[i]);
      else if (")]}".includes(ch) && stack.pop() !== ch) return false;
    }
    return !stack.length;
  }`,
  evictions: `function evictions(capacity, accesses) {
    const cache = new Set(), removed = [];
    for (const key of accesses) {
      cache.delete(key);
      cache.add(key);
      if (cache.size > capacity) {
        const first = cache.values().next().value;
        removed.push(first);
        cache.delete(first);
      }
    }
    return removed;
  }`,
  schedule: `function schedule(tasks, edges) {
    const remaining = new Set([...tasks].sort()), order = [];
    while (remaining.size) {
      const next = [...remaining].find(t => edges.every(([a,b]) => b !== t || !remaining.has(a)));
      if (next === undefined) return null;
      remaining.delete(next);
      order.push(next);
    }
    return order;
  }`,
  twoSum: `function twoSum(nums, target) {
    const seen = new Map();
    for (let i = 0; i < nums.length; i++) {
      if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
      seen.set(nums[i], i);
    }
    return null;
  }`,
  peak: `function peak(intervals) {
    const delta = new Map();
    for (const [a,b] of intervals) {
      delta.set(a, (delta.get(a) ?? 0) + 1);
      delta.set(b, (delta.get(b) ?? 0) - 1);
    }
    let active = 0, answer = [0,null];
    for (const [t,d] of [...delta].sort((a,b) => a[0]-b[0])) {
      active += d;
      if (active > answer[0]) answer = [active,t];
    }
    return answer;
  }`,
  reward: `function reward(jobs) {
    const sorted = [...jobs].sort((a,b) => a[1]-b[1]), best = [0];
    for (const [start,end,value] of sorted) {
      let lo = 0, hi = best.length - 1;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (sorted[mid][1] <= start) lo = mid + 1;
        else hi = mid;
      }
      best.push(Math.max(best.at(-1), best[lo] + value));
    }
    return best.at(-1);
  }`,
};
