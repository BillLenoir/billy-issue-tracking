import { query, resolver } from '@gqloom/core';
import { z } from 'zod';
import { WorkflowStateOption } from './types.js';
import { workflowStates } from '../db/schema.js';
import { workflowStateLabels } from '../domain/workflow.js';

export const workflowStateResolver = resolver({
  workflowStates: query(z.array(WorkflowStateOption))
    .description('Every workflow state with its display label, in workflow order.')
    .resolve(() => workflowStates.map((value) => ({ value, label: workflowStateLabels[value] }))),
});
