import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { formatCreated } from './format';
import { IssueForm, type IssueFormValues } from './IssueForm';
import { IssueTags } from './IssueTags';
import { Markdown } from './Markdown';
import { issueHref } from './useHashRoute';
import { graphql } from '../gql';
import type { WorkflowState } from '../gql/graphql';

const IssueQuery = graphql(`
  query Issue($id: ID!) {
    issue(id: $id) {
      id
      title
      description
      state
      createdAt
      parent {
        id
        title
      }
      children {
        id
        title
        state
      }
      tags {
        id
        title
      }
    }
    workflowStates {
      value
      label
    }
    tags {
      id
      title
    }
  }
`);

const UpdateIssueMutation = graphql(`
  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {
    updateIssue(id: $id, input: $input) {
      id
      title
      description
      state
      parent {
        id
        title
      }
    }
  }
`);

const DeleteIssueMutation = graphql(`
  mutation DeleteIssue($id: ID!) {
    deleteIssue(id: $id)
  }
`);

interface IssueDetailsProps {
  id: string;
  titleId: string;
  onDeleted: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** One issue: read view with Markdown, instant state and tag changes, an Edit form, and Delete. */
export function IssueDetails({ id, titleId, onDeleted, onDirtyChange }: IssueDetailsProps) {
  // Revalidate on open: another issue's edit may have changed this one's children.
  const { data, error } = useQuery(IssueQuery, {
    variables: { id },
    fetchPolicy: 'cache-and-network',
  });
  // Refetch the list (and this view) so filters and ordering reflect the change.
  const [update, updating] = useMutation(UpdateIssueMutation, { refetchQueries: 'active' });
  // Refetch only the list and its filters: refetching this view would find the issue gone.
  const [remove, removing] = useMutation(DeleteIssueMutation, {
    refetchQueries: ['Issues', 'FilterOptions'],
  });
  const [editing, setEditing] = useState(false);

  if (error) {
    return (
      <p className="message message-error" role="alert">
        Could not load the issue: {error.message}
      </p>
    );
  }
  if (!data) {
    return <p className="message">Loading…</p>;
  }
  const issue = data.issue;
  if (!issue) {
    return (
      <h2 id={titleId} className="message">
        Issue not found.
      </h2>
    );
  }

  const labels = new Map(data.workflowStates.map((state) => [state.value, state.label]));

  if (editing) {
    const save = (values: IssueFormValues) => {
      update({
        variables: {
          id,
          input: {
            title: values.title,
            description: values.description === '' ? null : values.description,
            parentId: values.parentId === '' ? null : values.parentId,
          },
        },
      })
        .then(() => setEditing(false))
        .catch(() => {}); // Shown from updating.error.
    };
    return (
      <>
        <h2 id={titleId}>Edit issue</h2>
        <IssueForm
          issueId={id}
          initial={{
            title: issue.title,
            description: issue.description ?? '',
            parentId: issue.parent?.id ?? '',
          }}
          submitLabel="Save"
          saving={updating.loading}
          error={updating.error?.message}
          onSubmit={save}
          onCancel={() => {
            updating.reset();
            setEditing(false);
          }}
          onDirtyChange={onDirtyChange}
        />
      </>
    );
  }

  const changeState = (state: WorkflowState) => {
    update({ variables: { id, input: { state } } }).catch(() => {}); // Shown from updating.error.
  };

  const confirmDelete = () => {
    if (!window.confirm(deleteWarning(issue.title, issue.children.length))) {
      return;
    }
    remove({ variables: { id } })
      .then(onDeleted)
      .catch(() => {}); // Shown from removing.error.
  };

  return (
    <article className="issue-details">
      <h2 id={titleId}>{issue.title}</h2>

      <dl className="issue-meta">
        <div>
          <dt>State</dt>
          <dd>
            <select
              value={issue.state}
              onChange={(event) => changeState(event.target.value as WorkflowState)}
              disabled={updating.loading}
              aria-label="State"
            >
              {data.workflowStates.map((state) => (
                <option key={state.value} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
          </dd>
        </div>
        <div>
          <dt>Parent</dt>
          <dd>
            {issue.parent ? (
              <a href={issueHref(issue.parent.id)}>{issue.parent.title}</a>
            ) : (
              <span className="muted">None (root issue)</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>
            <time dateTime={issue.createdAt}>{formatCreated(issue.createdAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Tags</dt>
          <dd>
            <IssueTags issueId={id} tags={issue.tags} allTags={data.tags} />
          </dd>
        </div>
      </dl>

      {updating.error && (
        <p className="message message-error" role="alert">
          {updating.error.message}
        </p>
      )}

      <section className="issue-description" aria-label="Description">
        {issue.description ? (
          <Markdown>{issue.description}</Markdown>
        ) : (
          <p className="muted">No description.</p>
        )}
      </section>

      {issue.children.length > 0 && (
        <section className="issue-children">
          <h3>Children</h3>
          <ul>
            {issue.children.map((child) => (
              <li key={child.id}>
                <a href={issueHref(child.id)}>{child.title}</a>{' '}
                <span className={`state state-${child.state.toLowerCase()}`}>
                  {labels.get(child.state) ?? child.state}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => {
            updating.reset();
            removing.reset();
            setEditing(true);
          }}
          disabled={removing.loading}
        >
          Edit
        </button>
        <button
          type="button"
          className="danger"
          onClick={confirmDelete}
          disabled={removing.loading}
        >
          Delete
        </button>
      </div>
      {removing.error && (
        <p className="message message-error" role="alert">
          Could not delete the issue: {removing.error.message}
        </p>
      )}
    </article>
  );
}

function deleteWarning(title: string, childCount: number): string {
  const warning = `Delete "${title}"? This can't be undone.`;
  if (childCount === 0) {
    return warning;
  }
  return childCount === 1
    ? `${warning} Its child will become a root issue.`
    : `${warning} Its ${childCount} children will become root issues.`;
}
