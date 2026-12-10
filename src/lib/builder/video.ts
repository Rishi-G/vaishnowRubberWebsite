// The builder's Video block embeds YouTube or Vimeo from a pasted link. Only those two players are accepted, so the
// block can never be used to frame an arbitrary site; anything else returns null and the block shows nothing.

export function videoEmbedUrl(input: unknown): string | null {
  if (typeof input !== 'string' || !input.trim()) return null
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.replace(/^www\.|^m\./, '')
  const id = (value: string | null | undefined, pattern: RegExp) => (value && pattern.test(value) ? value : null)
  const youtubeId = /^[A-Za-z0-9_-]{6,20}$/

  if (host === 'youtu.be') {
    const v = id(url.pathname.slice(1).split('/')[0], youtubeId)
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, rest] = url.pathname.split('/')
    const v = url.pathname === '/watch' ? id(url.searchParams.get('v'), youtubeId) : ['embed', 'shorts', 'live'].includes(kind) ? id(rest, youtubeId) : null
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const v = url.pathname.split('/').find((part) => /^\d{5,12}$/.test(part))
    return v ? `https://player.vimeo.com/video/${v}` : null
  }
  return null
}
