/** Strip basic HTML tags and collapse outer whitespace to mitigate stored XSS inputs. */
export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}
