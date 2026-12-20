import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { IssueFilters, type FilterValues } from './IssueFilters';
import { IssueTable } from './IssueTable';
import { useDebouncedValue } from './useDebouncedValue';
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
  const [filters, setFilters] = useState<FilterValues>(noFilters);
  const text = useDebouncedValue(filters.text.trim(), 250);
  const filter = useMemo(() => toIssueFilter({ ...filters, text }), [filters, text]);

  const options = useQuery(FilterOptionsQuery);
  const issues = useQuery(IssuesQuery, { variables: { filter } });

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
      <IssueFilters
        values={filters}
        onChange={setFilters}
        states={options.data?.workflowStates ?? []}
        tags={options.data?.tags ?? []}
      />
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
