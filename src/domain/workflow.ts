import type { WorkflowState } from '../db/schema';

export const workflowStateLabels: Record<WorkflowState, string> = {
  backlog: 'Backlog',
  in_progress: 'In Progress',
  done: 'Done',
  never_mind: 'Never Mind',
};
