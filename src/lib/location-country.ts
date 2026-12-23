const DEFAULT_COUNTRY = "US"

const US_STATES = [
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut",
  "delaware", "district of columbia", "florida", "georgia", "hawaii", "idaho", "illinois",
  "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland",
  "massachusetts", "michigan", "minnesota", "mississippi", "missouri", "montana",
  "nebraska", "nevada", "new hampshire", "new jersey", "new mexico", "new york",
  "north carolina", "north dakota", "ohio", "oklahoma", "oregon", "pennsylvania",
  "rhode island", "south carolina", "south dakota", "tennessee", "texas", "utah",
  "vermont", "virginia", "washington", "west virginia", "wisconsin", "wyoming",
  "puerto rico",
]

const US_STATE_CODES = [
  "al", "ak", "az", "ar", "ca", "co", "ct", "de", "dc", "fl", "ga", "hi", "id", "il",
  "in", "ia", "ks", "ky", "la", "me", "md", "ma", "mi", "mn", "ms", "mo", "mt", "ne",
  "nv", "nh", "nj", "nm", "ny", "nc", "nd", "oh", "ok", "or", "pa", "ri", "sc", "sd",
  "tn", "tx", "ut", "vt", "va", "wa", "wv", "wi", "wy", "pr",
]

const ALIASES: Record<string, string> = {
  usa: "US",
  "u.s.": "US",
  "u.s.a.": "US",
  "united states of america": "US",
  america: "US",
  uk: "GB",
  "u.k.": "GB",
  "great britain": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "northern ireland": "GB",
  "brunei darussalam": "BN",
  "viet nam": "VN",
  uae: "AE",
  "türkiye": "TR",
  turkiye: "TR",
  "republic of korea": "KR",
  korea: "KR",
  "czech republic": "CZ",
  "ivory coast": "CI",
}

let countryNames: Map<string, string> | null = null

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+\d[\d\s-]*$/, "")
    .replace(/\s+/g, " ")
    .trim()
}

function getCountryNames(): Map<string, string> {
  if (countryNames) return countryNames
  const names = new Map<string, string>()
  const display = new Intl.DisplayNames(["en"], { type: "region" })
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  for (const first of letters) {
    for (const second of letters) {
      const code = `${first}${second}`
      let name: string | undefined
      try {
        name = display.of(code)
      } catch {
        name = undefined
      }
      if (!name || name === code || name === "Unknown Region") continue
      names.set(normalize(name), code)
      const plain = name.replace(/\s*\(.*\)\s*$/, "").replace(/\s*&\s*/g, " and ")
      if (plain !== name) names.set(normalize(plain), code)
    }
  }
  for (const [alias, code] of Object.entries(ALIASES)) names.set(alias, code)
  countryNames = names
  return names
}

function isUsState(part: string): boolean {
  return US_STATES.includes(part) || US_STATE_CODES.includes(part)
}

/**
 * The ISO 3166-1 alpha-2 country a free-text search location points to.
 * The location picker writes non-US places as "City, Region, Country", so the
 * last named part decides. US states win over same-named countries (Georgia),
 * and a location that names no country keeps the US default.
 */
export function countryCodeForLocation(location: unknown): string {
  if (typeof location !== "string") return DEFAULT_COUNTRY
  const parts = location.split(",").map(normalize).filter(Boolean)
  if (!parts.length) return DEFAULT_COUNTRY

  const names = getCountryNames()
  const last = parts[parts.length - 1]
  if (isUsState(last)) return DEFAULT_COUNTRY
  const exact = names.get(last)
  if (exact) return exact

  const words = last.split(" ")
  for (let start = 0; start < words.length; start++) {
    const suffix = words.slice(start).join(" ")
    if (start > 0 && isUsState(suffix)) return DEFAULT_COUNTRY
    const code = start > 0 ? names.get(suffix) : undefined
    if (code) return code
  }
  return DEFAULT_COUNTRY
}
