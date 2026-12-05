export function normalizeContent(raw: string): string {
  return raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

export function isDuplicate(content: string, last: string | null): boolean {
  return last !== null && normalizeContent(content) === normalizeContent(last);
}
