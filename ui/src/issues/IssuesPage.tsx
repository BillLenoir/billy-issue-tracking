import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { IssueFilters, rootIssues, type FilterValues } from './IssueFilters';
import { IssueLayer } from './IssueLayer';
import { IssueTable } from './IssueTable';
import { useDebouncedValue } from './useDebouncedValue';
import { issueHref, newIssueHref, tagsHref, useHashRoute } from './useHashRoute';
import { graphql } from '../gql';
import type {
  FilterOptionsQuery as FilterOptionsQueryResult,
  IssueFilter,
  WorkflowState,
} from '../gql/graphql';
import { TagLayer } from '../tags/TagLayer';

const FilterOptionsQuery = graphql(`
  query FilterOptions {
    workflowStates {
      value
      label
    }
    tags {
      id
      title
    }
    issues {
      id
      title
      parent {
        id
      }
    }
  }
`);

const IssuesQuery = graphql(`
  query Issues($filter: IssueFilter) {
    issues(filter: $filter) {
      id
      title
      state
      createdAt
      tags {
        id
        title
      }
    }
  }
`);

const noFilters: FilterValues = { text: '', state: '', parent: '', tagIds: [] };

export function IssuesPage() {
  const { route, navigate, close, setDirty } = useHashRoute();
  const options = useQuery(FilterOptionsQuery);
  const allIssues = options.data?.issues;

  const [chosen, setFilters] = useState<FilterValues>(noFilters);
  const filters = useMemo(() => withoutDeleted(chosen, options.data), [chosen, options.data]);
  const text = useDebouncedValue(filters.text.trim(), 250);
  const filter = useMemo(() => toIssueFilter({ ...filters, text }), [filters, text]);
  const parents = useMemo(
    () => parentOptions(allIssues ?? [], filters.parent),
    [allIssues, filters.parent],
  );

  // Revalidate on every filter change: a create, edit or delete refetches only the current filter.
  const issues = useQuery(IssuesQuery, {
    variables: { filter },
    fetchPolicy: 'cache-and-network',
  });

  const stateLabels = useMemo(
    () =>
      new Map<WorkflowState, string>(
        options.data?.workflowStates.map((state) => [state.value, state.label]),
      ),
    [options.data],
  );

  // Keep showing the previous results while a new filter loads, instead of flashing empty.
  const shown = issues.data ?? issues.previousData;
  const error = options.error ?? issues.error;

  return (
    <section className="issues-page">
      <div className="toolbar">
        <IssueFilters
          values={filters}
          onChange={setFilters}
          states={options.data?.workflowStates ?? []}
          parents={parents}
          tags={options.data?.tags ?? []}
        />
        <div className="toolbar-actions">
          <a className="button" href={tagsHref}>
            Manage tags
          </a>
          <a className="button primary" href={newIssueHref}>
            New issue
          </a>
        </div>
      </div>
      {error ? (
        <p className="message message-error" role="alert">
          Could not load issues: {error.message}
        </p>
      ) : !shown ? (
        <p className="message">Loading issues…</p>
      ) : (
        <IssueTable
          issues={shown.issues}
          stateLabels={stateLabels}
          filtered={Object.keys(filter).length > 0}
        />
      )}
      {route.kind === 'tags' && <TagLayer onClose={() => close()} onDirtyChange={setDirty} />}
      {(route.kind === 'issue' || route.kind === 'new') && (
        <IssueLayer
          route={route}
          onClose={() => close()}
          onCreated={(id) => navigate(issueHref(id), { replace: true })}
          onDeleted={() => close({ replace: true })}
          onDirtyChange={setDirty}
        />
      )}
    </section>
  );
}

type ParentCandidate = FilterOptionsQueryResult['issues'][number];

/** A deleted parent or tag can't be filtered by, so fall back to any parent and drop the tag. */
function withoutDeleted(
  filters: FilterValues,
  options: FilterOptionsQueryResult | undefined,
): FilterValues {
  if (!options) {
    return filters;
  }
  const { parent, tagIds } = filters;
  const parentExists =
    parent === '' || parent === rootIssues || options.issues.some((issue) => issue.id === parent);
  return {
    ...filters,
    parent: parentExists ? parent : '',
    tagIds: tagIds.filter((id) => options.tags.some((tag) => tag.id === id)),
  };
}

/** Issues that have children, by title. The selected one stays when it loses its last child. */
function parentOptions(issues: readonly ParentCandidate[], selected: string): ParentCandidate[] {
  const parentIds = new Set(issues.map((issue) => issue.parent?.id));
  return issues
    .filter((issue) => parentIds.has(issue.id) || issue.id === selected)
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
}

/** Only set filters are sent: the API rejects null, except parentId: null for root issues. */
function toIssueFilter({ text, state, parent, tagIds }: FilterValues): IssueFilter {
  return {
    ...(text ? { text } : {}),
    ...(state ? { state } : {}),
    ...(parent ? { parentId: parent === rootIssues ? null : parent } : {}),
    ...(tagIds.length > 0 ? { tagIds } : {}),
  };
}
