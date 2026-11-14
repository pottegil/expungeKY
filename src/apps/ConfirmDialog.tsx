// Accessible confirm dialog (native <dialog>, modal: focus is trapped and the page behind is inert; Esc cancels).
import { useEffect, useRef } from "preact/hooks";

export function ConfirmDialog(p: { message: string; confirmLabel: string; cancelLabel: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else d.setAttribute("open", "");
    return () => {
      if (d.open && typeof d.close === "function") d.close();
    };
  }, []);
  return (
    <dialog ref={ref} class="confirm" aria-labelledby="confirm-text" onCancel={(e) => { e.preventDefault(); p.onCancel(); }}>
      <p id="confirm-text">{p.message}</p>
      <div class="screen-actions">
        <button type="button" class="btn btn-secondary" onClick={p.onCancel}>
          {p.cancelLabel}
        </button>
        <button type="button" class="btn btn-primary" autoFocus onClick={p.onConfirm}>
          {p.confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
