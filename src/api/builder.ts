import SchemaBuilder from '@pothos/core';
import type { AppDatabase } from '../db/index.js';
import type { issues, tags, WorkflowState } from '../db/schema.js';

export interface ApiContext {
  db: AppDatabase;
}

export interface WorkflowStateOption {
  value: WorkflowState;
  label: string;
}

export const builder = new SchemaBuilder<{
  Context: ApiContext;
  DefaultFieldNullability: false;
  Scalars: {
    ID: { Input: string; Output: string };
    DateTime: { Input: Date; Output: Date };
  };
  Objects: {
    Issue: typeof issues.$inferSelect;
    Tag: typeof tags.$inferSelect;
    WorkflowStateOption: WorkflowStateOption;
  };
}>({
  // Output fields are non-null unless marked nullable, matching the domain.
  defaultFieldNullability: false,
});

builder.queryType({});
builder.mutationType({});
