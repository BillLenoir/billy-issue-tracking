import { builder } from './builder.js';
import { workflowStates, type WorkflowState } from '../db/schema.js';
import { workflowStateLabels } from '../domain/workflow.js';

/** GraphQL values are upper case (BACKLOG); resolvers see the stored values (backlog). */
export const WorkflowStateEnum = builder.enumType('WorkflowState', {
  values: Object.fromEntries(
    workflowStates.map((state) => [state.toUpperCase(), { value: state }]),
  ) as Record<Uppercase<WorkflowState>, { value: WorkflowState }>,
});

builder.objectType('WorkflowStateOption', {
  fields: (t) => ({
    value: t.expose('value', { type: WorkflowStateEnum }),
    label: t.exposeString('label'),
  }),
});

builder.queryField('workflowStates', (t) =>
  t.field({
    type: ['WorkflowStateOption'],
    description: 'Every workflow state with its display label, in workflow order.',
    resolve: () => workflowStates.map((value) => ({ value, label: workflowStateLabels[value] })),
  }),
);
