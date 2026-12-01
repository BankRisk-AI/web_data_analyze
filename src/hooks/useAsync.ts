import { useCallback, useEffect, useRef, useState } from "react";
import { withSignal } from "../api/signal";

interface Options<T> {
  /** false = do not load (waiting for an input). */
  enabled?: boolean;
  /** Runs only for the answer that is still current. */
  onData?: (data: T) => void;
  onError?: (error: unknown) => void;
}
export interface AsyncState<T> {
  data: T | null; error: unknown; loading: boolean; reload: () => void;
}

const isAbort = (e: unknown) =>
  (e as { name?: string } | null)?.name === "AbortError";

/**
 * The one way pages load data. Each run gets an AbortController (its
 * signal reaches fetch through `withSignal`) and a request id: when the
 * inputs change or the page unmounts the old request is aborted, and an
 * answer that is not the latest request's is dropped, so a slower older
 * response can never overwrite a newer one.
 */
export function useAsync<T>(
  load: () => Promise<T>, deps: unknown[], options: Options<T> = {},
): AsyncState<T> {
  const enabled = options.enabled !== false;
  const [state, setState] = useState<{
    data: T | null; error: unknown; loading: boolean;
  }>({ data: null, error: null, loading: enabled });
  const latest = useRef(0);
  const opts = useRef(options);
  opts.current = options;
  const [tick, setTick] = useState(0);
  const inputs = useRef("");
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, loading: false });
      return;
    }
    const id = ++latest.current;
    const controller = new AbortController();
    // reload() keeps the shown data (polling); new inputs clear it
    const key = JSON.stringify(deps);
    const same = key === inputs.current;
    inputs.current = key;
    setState((prev) => same ? { ...prev, loading: true }
      : { data: null, error: null, loading: true });
    let promise: Promise<T>;
    try { promise = withSignal(controller.signal, load); }
    catch (e) { promise = Promise.reject(e); }
    promise.then((data) => {
      if (id !== latest.current) return;
      setState({ data, error: null, loading: false });
      opts.current.onData?.(data);
    }, (error) => {
      if (id !== latest.current || isAbort(error)) return;
      setState({ data: null, error, loading: false });
      opts.current.onError?.(error);
    });
    return () => { controller.abort(); latest.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, tick]);

  return { ...state, reload };
}

/**
 * Same guarantees as `useAsync`, for pages that keep their own state:
 * `onData`/`onError` run only for the latest request; older ones are
 * aborted and ignored. Use as a drop-in for
 * `useEffect(() => { api.x().then(set).catch(fail); }, deps)`.
 */
export function useLoad<T>(
  load: () => Promise<T>, onData: (data: T) => void,
  onError: ((error: unknown) => void) | undefined, deps: unknown[],
  enabled = true,
): void {
  const latest = useRef(0);
  const cb = useRef({ onData, onError });
  cb.current = { onData, onError };
  useEffect(() => {
    if (!enabled) return;
    const id = ++latest.current;
    const controller = new AbortController();
    let promise: Promise<T>;
    try { promise = withSignal(controller.signal, load); }
    catch (e) { promise = Promise.reject(e); }
    promise.then((data) => {
      if (id === latest.current) cb.current.onData(data);
    }, (error) => {
      if (id === latest.current && !isAbort(error)) cb.current.onError?.(error);
    });
    return () => { controller.abort(); latest.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled]);
}
