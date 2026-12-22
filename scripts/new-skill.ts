/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

/**
 * Scaffolds a new skill definition from the minimal template in
 * docs/SKILL_AUTHORING.md, so authors start from a clean skeleton rather than
 * by deleting parts of a copied skill.
 *
 *   npm run new:skill -- my-new-skill [--category <slug>] [--layer L1..L5]
 *
 * Writes content/skills/<slug>.yaml. Exits non-zero for a malformed slug, a
 * slug that already exists, or an unknown category or layer.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { scaffoldSkill, SLUG_PATTERN } from "../src/lib/scaffold";
import { LAYER_IDS, type LayerId } from "../src/lib/schema";

const ROOT = join(process.cwd(), "content");

function fail(message: string): never {
  console.error(`new:skill: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
let slug: string | undefined;
let category = "knowledge-management";
let layer = "L2";
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--category") category = args[++i] ?? fail("--category needs a value");
  else if (arg === "--layer") layer = args[++i] ?? fail("--layer needs a value");
  else if (arg.startsWith("-")) fail(`unknown option "${arg}"`);
  else if (slug === undefined) slug = arg;
  else fail(`unexpected argument "${arg}"`);
}

if (!slug) fail("usage: npm run new:skill -- <slug> [--category <slug>] [--layer L1..L5]");
if (slug.length < 2 || !SLUG_PATTERN.test(slug)) {
  fail(`"${slug}" is not a valid slug: use lowercase kebab or snake case, e.g. my-new-skill`);
}

const target = join(ROOT, "skills", `${slug}.yaml`);
if (existsSync(target)) fail(`content/skills/${slug}.yaml already exists`);

const categories = (
  parse(readFileSync(join(ROOT, "categories.yaml"), "utf8")).categories as { slug: string }[]
).map((c) => c.slug);
if (!categories.includes(category)) {
  fail(`unknown category "${category}"; one of: ${categories.join(", ")}`);
}
if (!(LAYER_IDS as readonly string[]).includes(layer)) {
  fail(`unknown layer "${layer}"; one of: ${LAYER_IDS.join(", ")}`);
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(target, scaffoldSkill(slug, { category, layer: layer as LayerId, date: today }));

console.log(`Wrote content/skills/${slug}.yaml (${category}, ${layer}).

Next:
  1. Edit content/skills/${slug}.yaml and replace every "TODO:" placeholder.
  2. npm run validate:content`);
