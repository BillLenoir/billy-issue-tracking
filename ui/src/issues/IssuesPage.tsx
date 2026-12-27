import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { IssueFilters, type FilterValues } from './IssueFilters';
import { IssueLayer } from './IssueLayer';
import { IssueTable } from './IssueTable';
import { useDebouncedValue } from './useDebouncedValue';
import { issueHref, newIssueHref, useHashRoute } from './useHashRoute';
import { graphql } from '../gql';
import type { IssueFilter, WorkflowState } from '../gql/graphql';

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

const noFilters: FilterValues = { text: '', state: '', tagIds: [] };

export function IssuesPage() {
  const { route, navigate, close } = useHashRoute();
  const [filters, setFilters] = useState<FilterValues>(noFilters);
  const text = useDebouncedValue(filters.text.trim(), 250);
  const filter = useMemo(() => toIssueFilter({ ...filters, text }), [filters, text]);

  const options = useQuery(FilterOptionsQuery);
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
          tags={options.data?.tags ?? []}
        />
        <a className="button primary" href={newIssueHref}>
          New issue
        </a>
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
      {route.kind !== 'list' && (
        <IssueLayer
          route={route}
          onClose={() => close()}
          onCreated={(id) => navigate(issueHref(id), { replace: true })}
          onDeleted={() => close({ replace: true })}
        />
      )}
    </section>
  );
}

/** Only set filters are sent: the API rejects null for these fields. */
function toIssueFilter({ text, state, tagIds }: FilterValues): IssueFilter {
  return {
    ...(text ? { text } : {}),
    ...(state ? { state } : {}),
    ...(tagIds.length > 0 ? { tagIds } : {}),
  };
}
