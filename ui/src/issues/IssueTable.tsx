import type { IssuesQuery, WorkflowState } from '../gql/graphql';

type IssueRow = IssuesQuery['issues'][number];

interface IssueTableProps {
  issues: readonly IssueRow[];
  stateLabels: ReadonlyMap<WorkflowState, string>;
  /** Whether any filter is set, to pick the right empty message. */
  filtered: boolean;
}

const createdFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function IssueTable({ issues, stateLabels, filtered }: IssueTableProps) {
  if (issues.length === 0) {
    return (
      <p className="message">{filtered ? 'No issues match these filters.' : 'No issues yet.'}</p>
    );
  }

  return (
    <table className="issue-table">
      <thead>
        <tr>
          <th scope="col">Title</th>
          <th scope="col">State</th>
          <th scope="col">Tags</th>
          <th scope="col">Created</th>
        </tr>
      </thead>
      <tbody>
        {issues.map((issue) => (
          <tr key={issue.id}>
            <td>{issue.title}</td>
            <td>
              <span className={`state state-${issue.state.toLowerCase()}`}>
                {stateLabels.get(issue.state) ?? issue.state}
              </span>
            </td>
            <td>
              {issue.tags.map((tag) => (
                <span key={tag.id} className="tag">
                  {tag.title}
                </span>
              ))}
            </td>
            <td>
              <time dateTime={issue.createdAt}>
                {createdFormat.format(new Date(issue.createdAt))}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
