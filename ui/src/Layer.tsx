import { useEffect, useRef, useState, type ReactNode } from 'react';

interface LayerControls {
  /** Closes the layer, asking first if there are unsaved edits. */
  requestClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

interface LayerProps {
  titleId: string;
  onClose: () => void;
  children: (controls: LayerControls) => ReactNode;
}

/**
 * A modal over the issue list, on the native <dialog>: it keeps focus inside, and Esc,
 * the close button or a click on the backdrop close it. Unsaved edits ask first.
 */
export function Layer({ titleId, onClose, children }: LayerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
    }
    return () => element?.close();
  }, []);

  const requestClose = () => {
    if (dirty && !window.confirm('Discard your unsaved changes?')) {
      return;
    }
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      className="layer"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          requestClose();
        }
      }}
    >
      <div className="layer-body">
        <button type="button" className="layer-close" aria-label="Close" onClick={requestClose}>
          ×
        </button>
        {children({ requestClose, onDirtyChange: setDirty })}
      </div>
    </dialog>
  );
}
