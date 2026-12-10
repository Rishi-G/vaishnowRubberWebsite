/**
 * A media URL made safe to write into CSS url("…") and <img src>: a same-site path or an http(s) URL. Whitespace,
 * quotes, backslashes and angle brackets are refused (a real media URL has them encoded); parentheses and apostrophes,
 * which file names may contain, are percent-encoded, which leaves the URL pointing at the same file.
 */
export function safeMediaUrl(url: unknown): string | undefined {
  if (typeof url !== 'string' || !/^(https?:\/\/|\/(?!\/))[^\s"\\<>]*$/i.test(url)) return undefined
  return url.replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
}
