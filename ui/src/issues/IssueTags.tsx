import { useMutation } from '@apollo/client/react';
import { useEffect, useRef } from 'react';
import { graphql } from '../gql';

const AttachTagMutation = graphql(`
  mutation AttachTag($issueId: ID!, $tagId: ID!) {
    attachTag(issueId: $issueId, tagId: $tagId) {
      id
      tags {
        id
        title
      }
    }
  }
`);

const DetachTagMutation = graphql(`
  mutation DetachTag($issueId: ID!, $tagId: ID!) {
    detachTag(issueId: $issueId, tagId: $tagId) {
      id
      tags {
        id
        title
      }
    }
  }
`);

interface Tag {
  id: string;
  title: string;
}

interface IssueTagsProps {
  issueId: string;
  tags: Tag[];
  /** Every tag there is. Tags are a controlled vocabulary, so only these can be attached. */
  allTags: Tag[];
}

/** An issue's tags. Attaching and detaching save at once. */
export function IssueTags({ issueId, tags, allTags }: IssueTagsProps) {
  // Refetch the list too: it shows tags and may be filtered by them.
  const [attach, attaching] = useMutation(AttachTagMutation, { refetchQueries: 'active' });
  const [detach, detaching] = useMutation(DetachTagMutation, { refetchQueries: 'active' });
  const saving = attaching.loading || detaching.loading;
  const error = attaching.error ?? detaching.error;

  const attached = new Set(tags.map((tag) => tag.id));
  const available = allTags.filter((tag) => !attached.has(tag.id));

  // Saving disables or removes the focused control, so put focus back when it finishes:
  // on the dropdown, or on the group when there is nothing left to add.
  const group = useRef<HTMLDivElement>(null);
  const select = useRef<HTMLSelectElement>(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (!saving && restoreFocus.current) {
      restoreFocus.current = false;
      (select.current ?? group.current)?.focus();
    }
  }, [saving]);

  const save = (mutate: typeof attach | typeof detach, tagId: string) => {
    attaching.reset();
    detaching.reset();
    restoreFocus.current = true;
    mutate({ variables: { issueId, tagId } }).catch(() => {}); // Shown from error.
  };

  return (
    <div ref={group} className="issue-tags" role="group" aria-label="Tags" tabIndex={-1}>
      {tags.map((tag) => (
        <span key={tag.id} className="tag">
          {tag.title}
          <button
            type="button"
            className="tag-remove"
            aria-label={`Remove tag ${tag.title}`}
            disabled={saving}
            onClick={() => save(detach, tag.id)}
          >
            ×
          </button>
        </span>
      ))}
      {allTags.length === 0 && <span className="muted">No tags defined</span>}
      {available.length > 0 && (
        <select
          ref={select}
          value=""
          onChange={(event) => save(attach, event.target.value)}
          disabled={saving}
          aria-label="Add tag"
        >
          <option value="" disabled>
            Add tag…
          </option>
          {available.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.title}
            </option>
          ))}
        </select>
      )}
      {error && (
        <p className="message message-error" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
