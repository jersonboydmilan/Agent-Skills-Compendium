/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

/**
 * Imports a SKILL.md package into the registry — the reverse of
 * `npm run export:skills`.
 *
 *   npm run import:skill -- path/to/SKILL.md
 *
 * Writes content/skills/<slug>.yaml and reports what it recovered, what it
 * could not map, and every field the author must still write. It never invents
 * what the format cannot carry: those fields are written as values that fail
 * the schema, so `npm run validate:content` rejects the file until an author
 * supplies them. An import that silently produced a passing file would let
 * unvalidated content into the registry.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import { skillFileSchema } from "../src/lib/schema";
import { parseSkillMd } from "../src/lib/skill-md";

function fail(message: string): never {
  console.error(`import:skill: ${message}`);
  process.exit(1);
}

const [source, ...rest] = process.argv.slice(2);
if (!source || rest.length) fail("usage: npm run import:skill -- path/to/SKILL.md");
if (!existsSync(source)) fail(`no such file: ${source}`);

const today = new Date().toISOString().slice(0, 10);
const result = parseSkillMd(readFileSync(source, "utf8"), today);
const slug = result.skill.slug as string;
if (!slug) fail(`${source} has no "name" in its frontmatter, so there is no slug to file it under`);

const target = join(process.cwd(), "content", "skills", `${slug}.yaml`);
if (existsSync(target)) fail(`content/skills/${slug}.yaml already exists; not overwriting it`);

const header = [
  `# Imported from ${source} on ${today} by npm run import:skill.`,
  result.missing.length
    ? `# validate:content will reject this file until these fields are written:\n#   ${result.missing.join(", ")}`
    : "# Every required field was recovered; review it before opening a pull request.",
].join("\n");
writeFileSync(target, `${header}\n${stringify({ skill: result.skill }, { lineWidth: 100 })}`);

const check = skillFileSchema.safeParse({ skill: result.skill });
const list = (items: string[]) => (items.length ? items.join(", ") : "none");
console.log(`Wrote content/skills/${slug}.yaml

  recovered   ${list(result.recovered)}
  write these ${list(result.missing)}
  not mapped  ${list(result.unmapped)}

${
  check.success
    ? "The definition validates. Review every field before opening a pull request."
    : `The definition does not validate yet (${check.error.issues.length} schema issue(s)). Write the fields above, then:
  npm run validate:content`
}`);
