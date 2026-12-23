/** Matches backend `resetRetailerPassword` generation (10 chars, min length 6). */
export function generateRetailerPassword(length = 10): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const base64url = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return (base64url + '1A').slice(0, length);
}
