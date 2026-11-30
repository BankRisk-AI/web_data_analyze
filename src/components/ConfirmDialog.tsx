import { useCallback, useEffect, useId, useRef, useState } from "react";
import "./dialog.css";

export interface AskOptions {
  title: string;
  message: string;
  /** Type-to-confirm: the confirm button needs exactly this text. */
  expected?: string;
  /** An input whose value is returned (for example a new password). */
  field?: { label: string; type?: string; minLength?: number; hint?: string };
  confirmLabel?: string;
}
type Result = string | null;

const FOCUSABLE = "button:not([disabled]), input:not([disabled]), "
  + "select:not([disabled]), [href], [tabindex]:not([tabindex='-1'])";

export function ConfirmDialog(
  { options, onResult }: { options: AskOptions; onResult: (v: Result) => void },
) {
  const { title, message, expected, field, confirmLabel } = options;
  const [value, setValue] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId(); const bodyId = useId();
  const needsInput = expected !== undefined || field !== undefined;
  const valid = expected !== undefined ? value === expected
    : field ? value.length >= (field.minLength ?? 1) : true;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector("input") as HTMLElement | null
      ?? box.current?.querySelector("button"))?.focus();
    return () => before?.focus?.();
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") { event.stopPropagation(); onResult(null); }
    if (event.key !== "Tab" || !box.current) return;
    const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0]; const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (valid) onResult(value);
  };
  return (
    <div className="dialog-backdrop" onMouseDown={() => onResult(null)}>
      <div ref={box} role="dialog" aria-modal="true" className="dialog"
        aria-labelledby={titleId} aria-describedby={bodyId}
        onKeyDown={onKeyDown} onMouseDown={(e) => e.stopPropagation()}>
        <form onSubmit={submit}>
          <h2 id={titleId}>{title}</h2>
          <p id={bodyId}>{message}</p>
          {needsInput && (
            <label>
              {expected !== undefined
                ? <>Type <strong>{expected}</strong> to confirm</>
                : field?.label}
              <input value={value} autoComplete="off"
                type={field?.type ?? "text"}
                onChange={(e) => setValue(e.target.value)} />
            </label>
          )}
          {field?.hint && <p className="muted">{field.hint}</p>}
          <div className="row gap">
            <button type="button" onClick={() => onResult(null)}>Cancel</button>
            <button type="submit" className="primary" disabled={!valid}>
              {confirmLabel ?? "Confirm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** `ask(...)` resolves to the typed value ("" if none) or null if cancelled. */
export function useConfirm() {
  const [state, setState] = useState<
    { options: AskOptions; resolve: (v: Result) => void } | null>(null);
  const ask = useCallback((options: AskOptions) =>
    new Promise<Result>((resolve) => setState({ options, resolve })), []);
  const dialog = state && (
    <ConfirmDialog options={state.options}
      onResult={(v) => { state.resolve(v); setState(null); }} />
  );
  return { ask, dialog };
}
