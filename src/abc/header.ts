const lineRe = (key: string) => new RegExp(`^${key}:(.*)$`, 'm')

export function getHeader(abc: string, key: string): string {
  const m = abc.match(lineRe(key))
  return m ? m[1].trim() : ''
}

export function setHeader(abc: string, key: string, value: string): string {
  const line = `${key}:${value}`
  const re = lineRe(key)
  if (re.test(abc)) return abc.replace(re, () => line)
  if (/^K:/m.test(abc)) return abc.replace(/^K:/m, () => `${line}\nK:`)
  return `${line}\n${abc}`
}
