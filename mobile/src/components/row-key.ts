const keys = new WeakMap<object, number>();
let last = 0;

export function rowKey(value: object): number {
  let key = keys.get(value);
  if (key === undefined) {
    key = ++last;
    keys.set(value, key);
  }
  return key;
}
