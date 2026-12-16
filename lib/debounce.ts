export type Debounced<A extends unknown[]> = ((...args: A) => void) & {
  /** 立即执行尚未执行的那次调用（没有待执行的调用时什么也不做）。 */
  flush(): void;
  /** 丢弃尚未执行的调用。 */
  cancel(): void;
  pending(): boolean;
};

/** 连续调用时只在停顿 wait 毫秒后执行最后一次，用于减少长文输入时的重复工作。 */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number): Debounced<A> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: A | undefined;
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    last = undefined;
  }
  function flush() {
    const args = last;
    cancel();
    if (args) fn(...args);
  }
  const call = (...args: A) => {
    last = args;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(flush, Math.max(0, wait));
  };
  return Object.assign(call, { flush, cancel, pending: () => last !== undefined });
}
