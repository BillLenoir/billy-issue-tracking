import { useMutation, useQuery } from '@apollo/client/react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { graphql } from '../gql';

const TagListQuery = graphql(`
  query TagList {
    tags {
      id
      title
    }
    issues {
      id
      tags {
        id
      }
    }
  }
`);

const CreateTagMutation = graphql(`
  mutation CreateTag($input: CreateTagInput!) {
    createTag(input: $input) {
      id
      title
    }
  }
`);

const UpdateTagMutation = graphql(`
  mutation UpdateTag($id: ID!, $input: UpdateTagInput!) {
    updateTag(id: $id, input: $input) {
      id
      title
    }
  }
`);

const DeleteTagMutation = graphql(`
  mutation DeleteTag($id: ID!) {
    deleteTag(id: $id)
  }
`);

interface Tag {
  id: string;
  title: string;
}

interface TagListProps {
  titleId: string;
  onDirtyChange: (dirty: boolean) => void;
}

/** Every tag, with create, rename and delete. This is the only place that changes tags. */
export function TagList({ titleId, onDirtyChange }: TagListProps) {
  const { data, error } = useQuery(TagListQuery, { fetchPolicy: 'cache-and-network' });
  // Refetch the issue list and its filters too: both show tags.
  const [create, creating] = useMutation(CreateTagMutation, { refetchQueries: 'active' });
  const [update, updating] = useMutation(UpdateTagMutation, { refetchQueries: 'active' });
  const [remove, removing] = useMutation(DeleteTagMutation, { refetchQueries: 'active' });

  const [newTitle, setNewTitle] = useState('');
  /** The tag being renamed, one at a time, with the title typed so far. */
  const [renaming, setRenaming] = useState<{ tag: Tag; title: string } | null>(null);
  /** The last tag renamed: its Rename button takes focus back when the form closes. */
  const [lastRenamed, setLastRenamed] = useState<string | null>(null);
  const newTitleInput = useRef<HTMLInputElement>(null);

  const dirty = newTitle !== '' || (renaming !== null && renaming.title !== renaming.tag.title);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const issueCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const issue of data?.issues ?? []) {
      for (const tag of issue.tags) {
        counts.set(tag.id, (counts.get(tag.id) ?? 0) + 1);
      }
    }
    return counts;
  }, [data]);

  const add = (event: FormEvent) => {
    event.preventDefault();
    create({ variables: { input: { title: newTitle } } })
      .then(() => {
        setNewTitle('');
        newTitleInput.current?.focus();
      })
      .catch(() => {}); // Shown from creating.error.
  };

  const startRename = (tag: Tag) => {
    updating.reset();
    removing.reset();
    setRenaming({ tag, title: tag.title });
  };

  const endRename = () => {
    updating.reset();
    setLastRenamed(renaming?.tag.id ?? null);
    setRenaming(null);
  };

  const saveRename = (event: FormEvent) => {
    event.preventDefault();
    if (!renaming) {
      return;
    }
    if (renaming.title === renaming.tag.title) {
      endRename();
      return;
    }
    update({ variables: { id: renaming.tag.id, input: { title: renaming.title } } })
      .then(endRename)
      .catch(() => {}); // Shown from updating.error.
  };

  const confirmDelete = (tag: Tag) => {
    if (!window.confirm(deleteWarning(tag.title, issueCounts.get(tag.id) ?? 0))) {
      return;
    }
    remove({ variables: { id: tag.id } })
      .then(() => newTitleInput.current?.focus()) // The button that had focus is gone.
      .catch(() => {}); // Shown from removing.error.
  };

  return (
    <>
      <h2 id={titleId}>Manage tags</h2>

      <form className="tag-form" onSubmit={add}>
        <input
          ref={newTitleInput}
          value={newTitle}
          onChange={(event) => {
            creating.reset();
            setNewTitle(event.target.value);
          }}
          readOnly={creating.loading}
          placeholder="New tag"
          aria-label="New tag"
          required
        />
        <button type="submit" className="primary" disabled={creating.loading}>
          Add tag
        </button>
      </form>
      <ErrorMessage message={creating.error?.message} />
      <ErrorMessage
        message={removing.error && `Could not delete the tag: ${removing.error.message}`}
      />

      {error ? (
        <ErrorMessage message={`Could not load tags: ${error.message}`} />
      ) : !data ? (
        <p className="message">Loading tags…</p>
      ) : data.tags.length === 0 ? (
        <p className="message">No tags yet.</p>
      ) : (
        <ul className="tag-list">
          {data.tags.map((tag) =>
            renaming?.tag.id === tag.id ? (
              <li key={tag.id}>
                <form className="tag-form" onSubmit={saveRename}>
                  <input
                    value={renaming.title}
                    onChange={(event) => {
                      updating.reset();
                      setRenaming({ tag: renaming.tag, title: event.target.value });
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault(); // Otherwise Esc closes the layer.
                        endRename();
                      }
                    }}
                    readOnly={updating.loading}
                    aria-label={`New title for ${tag.title}`}
                    required
                    autoFocus
                  />
                  <button type="submit" className="primary" disabled={updating.loading}>
                    Save
                  </button>
                  <button type="button" onClick={endRename} disabled={updating.loading}>
                    Cancel
                  </button>
                </form>
                <ErrorMessage message={updating.error?.message} />
              </li>
            ) : (
              <li key={tag.id} className="tag-row">
                <span className="tag">{tag.title}</span>
                <span className="muted">{countIssues(issueCounts.get(tag.id) ?? 0)}</span>
                <button
                  type="button"
                  aria-label={`Rename ${tag.title}`}
                  onClick={() => startRename(tag)}
                  disabled={renaming !== null || removing.loading}
                  autoFocus={lastRenamed === tag.id}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="danger"
                  aria-label={`Delete ${tag.title}`}
                  onClick={() => confirmDelete(tag)}
                  disabled={renaming !== null || removing.loading}
                >
                  Delete
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </>
  );
}

function ErrorMessage({ message }: { message?: string }) {
  return message ? (
    <p className="message message-error" role="alert">
      {message}
    </p>
  ) : null;
}

function countIssues(count: number): string {
  return count === 1 ? '1 issue' : `${count} issues`;
}

function deleteWarning(title: string, issueCount: number): string {
  const warning = `Delete "${title}"? This can't be undone.`;
  return issueCount === 0
    ? warning
    : `${warning} It will be removed from ${countIssues(issueCount)}.`;
}
