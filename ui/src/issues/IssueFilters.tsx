import type { WorkflowState } from '../gql/graphql';

export interface FilterValues {
  text: string;
  /** Empty for any state. */
  state: WorkflowState | '';
  tagIds: string[];
}

interface IssueFiltersProps {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  states: { value: WorkflowState; label: string }[];
  tags: { id: string; title: string }[];
}

export function IssueFilters({ values, onChange, states, tags }: IssueFiltersProps) {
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
