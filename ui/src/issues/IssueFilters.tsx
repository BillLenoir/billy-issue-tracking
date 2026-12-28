import type { WorkflowState } from '../gql/graphql';

/** The parent filter's value for root issues only. Issue IDs are UUIDs, so it can't match one. */
export const rootIssues = 'root';

export interface FilterValues {
  text: string;
  /** Empty for any state. */
  state: WorkflowState | '';
  /** Empty for any parent, rootIssues for none, or the parent's ID. */
  parent: string;
  tagIds: string[];
}

interface IssueFiltersProps {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  states: { value: WorkflowState; label: string }[];
  parents: { id: string; title: string }[];
  tags: { id: string; title: string }[];
}

export function IssueFilters({ values, onChange, states, parents, tags }: IssueFiltersProps) {
  const toggleTag = (tagId: string) =>
    onChange({
      ...values,
      tagIds: values.tagIds.includes(tagId)
        ? values.tagIds.filter((id) => id !== tagId)
        : [...values.tagIds, tagId],
    });

  return (
    <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
      <label className="filter">
        <span>Search</span>
        <input
          type="search"
          placeholder="Title or description"
          value={values.text}
          onChange={(event) => onChange({ ...values, text: event.target.value })}
        />
      </label>

      <label className="filter">
        <span>State</span>
        <select
          value={values.state}
          onChange={(event) =>
            onChange({ ...values, state: event.target.value as FilterValues['state'] })
          }
        >
          <option value="">Any state</option>
          {states.map((state) => (
            <option key={state.value} value={state.value}>
              {state.label}
            </option>
          ))}
        </select>
      </label>

      <label className="filter">
        <span>Parent</span>
        <select
          value={values.parent}
          onChange={(event) => onChange({ ...values, parent: event.target.value })}
        >
          <option value="">Any parent</option>
          <option value={rootIssues}>None (root issues)</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.title}
            </option>
          ))}
        </select>
      </label>

      {tags.length > 0 && (
        <fieldset className="filter filter-tags">
          <legend>Tags (issues with all selected)</legend>
          {tags.map((tag) => (
            <label key={tag.id} className="tag-option">
              <input
                type="checkbox"
                checked={values.tagIds.includes(tag.id)}
                onChange={() => toggleTag(tag.id)}
              />
              {tag.title}
            </label>
          ))}
        </fieldset>
      )}
    </form>
  );
}
