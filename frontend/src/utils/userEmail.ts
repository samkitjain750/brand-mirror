/** Auto-generated placeholder emails from earlier retailer creation flow. */
export function isPlaceholderRetailerEmail(email?: string | null): boolean {
  return !email || email.endsWith('@mirror.retailer');
}

export function formatUserEmail(email?: string | null): string {
  return isPlaceholderRetailerEmail(email) ? 'Not set' : email!;
}
