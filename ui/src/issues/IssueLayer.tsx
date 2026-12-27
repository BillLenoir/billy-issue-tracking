import { useEffect, useRef, useState } from 'react';
import { IssueDetails } from './IssueDetails';
import { NewIssue } from './NewIssue';

const titleId = 'issue-layer-title';

interface IssueLayerProps {
  route: { kind: 'issue'; id: string } | { kind: 'new' };
  onClose: () => void;
  onCreated: (id: string) => void;
  onDeleted: () => void;
}

/**
 * A modal over the issue list, on the native <dialog>: it keeps focus inside, and Esc,
 * the close button or a click on the backdrop close it. Unsaved edits ask first.
 */
export function IssueLayer({ route, onClose, onCreated, onDeleted }: IssueLayerProps) {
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
        {route.kind === 'new' ? (
          <NewIssue
            titleId={titleId}
            onCreated={onCreated}
            onCancel={requestClose}
            onDirtyChange={setDirty}
          />
        ) : (
          // Keyed by issue, so moving to a parent or child starts fresh (not in edit mode).
          <IssueDetails
            key={route.id}
            id={route.id}
            titleId={titleId}
            onDeleted={onDeleted}
            onDirtyChange={setDirty}
          />
        )}
      </div>
    </dialog>
  );
}
