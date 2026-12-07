/** Room editor mutations must reach the server in the same order they were scheduled. */
export function createSaveQueue() {
  let tail: Promise<unknown> = Promise.resolve()
  return {
    enqueue<T>(operation: () => Promise<T>): Promise<T> {
      const result = tail.then(operation)
      tail = result.catch(() => {})
      return result
    },
  }
}
