import { useQuery } from '@apollo/client/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { graphql } from '../gql';

const ParentOptionsQuery = graphql(`
  query ParentOptions {
    issues {
      id
      title
      parent {
        id
      }
    }
  }
`);

export interface IssueFormValues {
  title: string;
  /** Markdown; empty means no description. */
  description: string;
  /** Empty means a root issue. */
  parentId: string;
}

interface IssueFormProps {
  /** The issue being edited: it and its descendants can't be its parent. Omit when creating. */
  issueId?: string;
  initial: IssueFormValues;
  submitLabel: string;
  saving: boolean;
  error?: string;
  onSubmit: (values: IssueFormValues) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function IssueForm({
  issueId,
  initial,
  submitLabel,
  saving,
  error,
  onSubmit,
  onCancel,
  onDirtyChange,
}: IssueFormProps) {
  const [values, setValues] = useState(initial);
  const dirty =
    values.title !== initial.title ||
    values.description !== initial.description ||
    values.parentId !== initial.parentId;

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  // Revalidate each time the form opens, so new issues and parent changes show up.
  const parents = useQuery(ParentOptionsQuery, { fetchPolicy: 'cache-and-network' });
  const parentOptions = useMemo(() => {
    const all = parents.data?.issues ?? [];
    const excluded = issueId ? withDescendants(issueId, all) : new Set<string>();
    return all
      .filter((issue) => !excluded.has(issue.id))
      .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  }, [parents.data, issueId]);

  const set = (field: keyof IssueFormValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(values);
  };

  return (
    <form className="issue-form" onSubmit={submit}>
      <label className="field">
        Title
        <input
          value={values.title}
          onChange={(event) => set('title')(event.target.value)}
          required
          autoFocus
        />
      </label>
      <label className="field">
        <span>
          Description <span className="hint">(Markdown)</span>
        </span>
        <textarea
          value={values.description}
          onChange={(event) => set('description')(event.target.value)}
          rows={14}
        />
      </label>
      <label className="field">
        Parent
        <select value={values.parentId} onChange={(event) => set('parentId')(event.target.value)}>
          <option value="">None (root issue)</option>
          {parentOptions.map((issue) => (
            <option key={issue.id} value={issue.id}>
              {issue.title}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="message message-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** The issue and everything below it: choosing any of them as parent would make a cycle. */
function withDescendants(
  rootId: string,
  issues: readonly { id: string; parent?: { id: string } | null }[],
): Set<string> {
  const children = new Map<string, string[]>();
  for (const issue of issues) {
    if (issue.parent) {
      children.set(issue.parent.id, [...(children.get(issue.parent.id) ?? []), issue.id]);
    }
  }
  const found = new Set<string>();
  const stack = [rootId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (!found.has(id)) {
      found.add(id);
      stack.push(...(children.get(id) ?? []));
    }
  }
  return found;
}
