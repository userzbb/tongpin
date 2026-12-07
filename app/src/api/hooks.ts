import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { ApiError } from './types';

type State<T> = { data: T | null; loading: boolean; error: string | null };

export function errorMessage(e: unknown): string {
  const err = e as Partial<ApiError> | undefined;
  return err?.message ?? '网络异常，请稍后重试';
}

/** 一个够用的请求 hook：loading / error / reload，卸载后不再写状态 */
export function useResource<T>(load: () => Promise<T>, deps: readonly unknown[] = []) {
  const loadRef = useRef(load);
  loadRef.current = load;
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ data: prev.data, loading: true, error: null }));
    loadRef.current().then(
      (data) => {
        if (alive) setState({ data, loading: false, error: null });
      },
      (e: unknown) => {
        if (alive) setState({ data: null, loading: false, error: errorMessage(e) });
      },
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return { ...state, reload };
}

/** 写操作：防重复点击 + 错误透出 */
export function useAction<Args extends unknown[], R>(action: (...args: Args) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<R | undefined> => {
      if (pending) return undefined;
      setPending(true);
      setError(null);
      try {
        return await action(...args);
      } catch (e) {
        setError(errorMessage(e));
        return undefined;
      } finally {
        setPending(false);
      }
    },
    [action, pending],
  );

  return { run, pending, error };
}

/** 返回页面时重新拉数据（改资料、读完消息后列表要跟着变） */
export function useRefreshOnFocus(reload: () => void) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      reload();
    }, [reload]),
  );
}
