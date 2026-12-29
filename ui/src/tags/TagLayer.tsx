import { TagList } from './TagList';
import { Layer } from '../Layer';

const titleId = 'tag-layer-title';

interface TagLayerProps {
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Tag management in a modal layer. */
export function TagLayer({ onClose, onDirtyChange }: TagLayerProps) {
  return (
    <Layer titleId={titleId} onClose={onClose}>
      <TagList titleId={titleId} onDirtyChange={onDirtyChange} />
    </Layer>
  );
}
