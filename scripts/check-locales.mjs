import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import ts from "typescript"

const locales = ["fr", "es", "de", "it"]
const sources = new Set()
const root = "src/lib/localization"
const sections = readdirSync(root + "/feature-catalogs/fr").filter(f => f.endsWith(".json")).sort()
const json = file => JSON.parse(readFileSync(file, "utf8"))
const variables = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
function check(source, text, file) {
  assert.ok(typeof text === "string" && text.trim(), file + ": " + source)
  assert.deepEqual(variables(text), variables(source), file + ": " + source)
  sources.add(source)
}
for (const locale of locales) {
  const dir = root + "/feature-catalogs/" + locale + "/"
  assert.deepEqual(readdirSync(dir).filter(f => f.endsWith(".json")).sort(), sections)
  for (const file of sections) {
    const messages = json(dir + file)
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(json(root + "/feature-catalogs/fr/" + file)).sort(), dir + file)
    for (const [source, text] of Object.entries(messages)) check(source, text, dir + file)
  }
  for (const [key, source] of Object.entries(json("src/_gt/en.json"))) check(source, json("src/_gt/" + locale + ".json")[key], "metadata")
}
for (const [file, name] of [["marketing-copy", "marketingMessages"], ["shell-copy", "shellMessages"]]) {
  const code = ts.transpile(readFileSync(root + "/" + file + ".ts", "utf8"), { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
  const catalogs = (await import("data:text/javascript;base64," + Buffer.from(code).toString("base64")))[name]
  const keys = new Set(locales.flatMap(locale => Object.keys(catalogs[locale])))
  for (const locale of locales) for (const source of keys) check(source, catalogs[locale][source], file + "/" + locale)
}

const temp = mkdtempSync(path.join(tmpdir(), "pipeleadfinder-gt-"))
try {
  const source = Object.fromEntries([...sources].sort().map((text, index) => ["s" + index, text.replaceAll("'", "''").replace(/<|>|\{\{\w+\}\}/g, v => "'" + v + "'")]))
  writeFileSync(path.join(temp, "source.json"), JSON.stringify(source))
  writeFileSync(path.join(temp, "gt.config.json"), JSON.stringify({defaultLocale:"en", locales, files:{gt:{output:path.relative(process.cwd(),path.join(temp,"[locale].json"))}}}))
  execFileSync("gt", ["--skip-version-check", "generate", "-c", path.join(temp, "gt.config.json"), "--dictionary", path.relative(process.cwd(), path.join(temp, "source.json"))], {stdio:"inherit"})
  assert.deepEqual(new Set(Object.values(json(path.join(temp, "en.json")))), new Set(Object.values(source)))
} finally { rmSync(temp, { recursive:true, force:true }) }
console.log(`${sources.size} General Translation source messages, ${sections.length} feature sections, 4 regional locales.`)
