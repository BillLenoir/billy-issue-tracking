import { TagList } from './TagList';
import { Layer } from '../Layer';

const titleId = 'tag-layer-title';

/** Tag management in a modal layer. */
export function TagLayer({ onClose }: { onClose: () => void }) {
  return (
    <Layer titleId={titleId} onClose={onClose}>
      {({ onDirtyChange }) => <TagList titleId={titleId} onDirtyChange={onDirtyChange} />}
    </Layer>
  );
}
