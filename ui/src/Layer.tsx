import { useEffect, useRef, type ReactNode } from 'react';

interface LayerProps {
  titleId: string;
  /** Asked to close. The layer stays open if the user keeps unsaved edits. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal over the issue list, on the native <dialog>: it keeps focus inside, and Esc,
 * the close button or a click on the backdrop close it.
 */
export function Layer({ titleId, onClose, children }: LayerProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
    }
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="layer"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="layer-body">
        <button type="button" className="layer-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
