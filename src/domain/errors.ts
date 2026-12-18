export type DomainErrorCode =
  | 'INVALID_TITLE'
  | 'INVALID_WORKFLOW_STATE'
  | 'ISSUE_CYCLE'
  | 'ISSUE_NOT_FOUND'
  | 'TAG_NOT_FOUND'
  | 'TAG_TITLE_TAKEN';

export class DomainError extends Error {
  public constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
