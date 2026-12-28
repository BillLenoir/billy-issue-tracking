import { IssueDetails } from './IssueDetails';
import { NewIssue } from './NewIssue';
import { Layer } from '../Layer';

const titleId = 'issue-layer-title';

interface IssueLayerProps {
  route: { kind: 'issue'; id: string } | { kind: 'new' };
  onClose: () => void;
  onCreated: (id: string) => void;
  onDeleted: () => void;
}

/** One issue, or the create form, in a modal layer. */
export function IssueLayer({ route, onClose, onCreated, onDeleted }: IssueLayerProps) {
  return (
    <Layer titleId={titleId} onClose={onClose}>
      {({ requestClose, onDirtyChange }) =>
        route.kind === 'new' ? (
          <NewIssue
            titleId={titleId}
            onCreated={onCreated}
            onCancel={requestClose}
            onDirtyChange={onDirtyChange}
          />
        ) : (
          // Keyed by issue, so moving to a parent or child starts fresh (not in edit mode).
          <IssueDetails
            key={route.id}
            id={route.id}
            titleId={titleId}
            onDeleted={onDeleted}
            onDirtyChange={onDirtyChange}
          />
        )
      }
    </Layer>
  );
}
