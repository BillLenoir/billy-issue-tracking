import { useMutation } from '@apollo/client/react';
import { IssueForm, type IssueFormValues } from './IssueForm';
import { graphql } from '../gql';

const CreateIssueMutation = graphql(`
  mutation CreateIssue($input: CreateIssueInput!) {
    createIssue(input: $input) {
      id
    }
  }
`);

const empty: IssueFormValues = { title: '', description: '', parentId: '' };

interface NewIssueProps {
  titleId: string;
  onCreated: (id: string) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** The create form. New issues start in Backlog. */
export function NewIssue({ titleId, onCreated, onCancel, onDirtyChange }: NewIssueProps) {
  const [create, creating] = useMutation(CreateIssueMutation, { refetchQueries: 'active' });

  const save = (values: IssueFormValues) => {
    // Only set fields are sent: the API rejects null where it has no meaning.
    create({
      variables: {
        input: {
          title: values.title,
          ...(values.description ? { description: values.description } : {}),
          ...(values.parentId ? { parentId: values.parentId } : {}),
        },
      },
    })
      .then((result) => {
        if (result.data) {
          onCreated(result.data.createIssue.id);
        }
      })
      .catch(() => {}); // Shown from creating.error.
  };

  return (
    <>
      <h2 id={titleId}>New issue</h2>
      <IssueForm
        initial={empty}
        submitLabel="Create issue"
        saving={creating.loading}
        error={creating.error?.message}
        onSubmit={save}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
      />
    </>
  );
}
