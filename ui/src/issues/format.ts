const createdFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
  hourCycle: 'h23', // 24-hour clock in every locale, with midnight as 00:00
});

/** Formats an ISO DateTime from the API for display. */
export function formatCreated(iso: string): string {
  return createdFormat.format(new Date(iso));
}
