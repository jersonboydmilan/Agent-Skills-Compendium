/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

/**
 * Exports each skill as a SKILL.md package — YAML frontmatter plus a rendered
 * body — into `dist/skills/<category>/<slug>/SKILL.md`.
 *
 * This is a REPRESENTATION, not a second source of truth. The canonical
 * definition is `content/skills/<slug>.yaml`; this exporter derives the
 * packaging form so the same capability can travel into ecosystems that expect
 * SKILL.md, without anyone maintaining two copies that drift apart.
 *
 * Output is generated on demand and is not committed. Run:
 *   npm run export:skills
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { skillFileSchema } from "../src/lib/schema";
import { renderSkillMd } from "../src/lib/skill-md";

const OUT = join(process.cwd(), "dist", "skills");

rmSync(OUT, { recursive: true, force: true });
const dir = join(process.cwd(), "content", "skills");
let count = 0;
const byCategory = new Map<string, number>();

for (const file of readdirSync(dir).filter((f) => f.endsWith(".yaml"))) {
  const skill = skillFileSchema.parse(parse(readFileSync(join(dir, file), "utf8"))).skill;
  const target = join(OUT, skill.category, skill.slug);
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "SKILL.md"), renderSkillMd(skill));
  count += 1;
  byCategory.set(skill.category, (byCategory.get(skill.category) ?? 0) + 1);
}

console.log(`exported ${count} SKILL.md packages into dist/skills/`);
console.log(`across ${byCategory.size} categories`);
