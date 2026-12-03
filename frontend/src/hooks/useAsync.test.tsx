import { describe, it, expect } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useAsync } from './useAsync';

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe('useAsync', () => {
  it('starts loading, then exposes the data', async () => {
    const d = deferred<string>();
    const { result } = renderHook(() => useAsync(() => d.promise, []));
    expect(result.current.loading).toBe(true);
    await act(async () => d.resolve('hello'));
    await waitFor(() => expect(result.current.data).toBe('hello'));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('exposes a friendly message when the loader fails', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.reject(new Error('boom')), []));
    await waitFor(() => expect(result.current.error).toBe('boom'));
    expect(result.current.loading).toBe(false);
  });

  it('ignores a slow response from a previous dependency value', async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const loaders: Record<string, () => Promise<string>> = { a: () => slow.promise, b: () => fast.promise };
    const { result, rerender } = renderHook(({ id }) => useAsync(() => loaders[id](), [id]), { initialProps: { id: 'a' } });

    rerender({ id: 'b' });
    await act(async () => fast.resolve('B'));
    await waitFor(() => expect(result.current.data).toBe('B'));

    await act(async () => slow.resolve('A')); // arrives late: must not overwrite B
    expect(result.current.data).toBe('B');
  });

  it('reload runs the loader again', async () => {
    let calls = 0;
    const { result } = renderHook(() => useAsync(async () => ++calls, []));
    await waitFor(() => expect(result.current.data).toBe(1));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe(2));
  });
});
