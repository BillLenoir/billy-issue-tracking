const createdFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Formats an ISO DateTime from the API for display. */
export function formatCreated(iso: string): string {
  return createdFormat.format(new Date(iso));
}
