import { strict as assert } from "node:assert";
import { test } from "node:test";
import { repository } from "../src/lib/content-store";
import { skillFileSchema } from "../src/lib/schema";
import { NOT_IN_FORMAT, parseSkillMd, renderSkillMd } from "../src/lib/skill-md";

const TODAY = "2026-12-22";
// Fields SKILL.md does not carry, or that import derives rather than reads.
const NOT_CARRIED = new Set<string>([
  ...NOT_IN_FORMAT,
  "id",
  "domain",
  "tags",
  "created_at",
  "updated_at",
]);

test("every skill survives export to SKILL.md and import back, on every field the format carries", async () => {
  const skills = await repository.listSkills();
  assert.ok(skills.length > 0);
  for (const source of skills) {
    const { skill, missing, unmapped } = parseSkillMd(renderSkillMd(source), TODAY);
    for (const [field, value] of Object.entries(source)) {
      if (NOT_CARRIED.has(field)) continue;
      assert.deepEqual(skill[field], value, `${source.slug}.${field} changed in the round trip`);
    }
    assert.equal(skill.id, source.id, `${source.slug}: id is derived from the slug`);
    assert.deepEqual(missing, [...NOT_IN_FORMAT], `${source.slug}: unexpected missing fields`);
    assert.deepEqual(unmapped, [], `${source.slug}: exported sections went unread`);
  }
});

test("an import never validates on its own: the fields the format cannot carry fail the schema", async () => {
  const [source] = await repository.listSkills();
  const { skill } = parseSkillMd(renderSkillMd(source), TODAY);
  const parsed = skillFileSchema.safeParse({ skill });
  assert.ok(!parsed.success);
  const failing = new Set(parsed.error.issues.map((issue) => String(issue.path[1])));
  assert.deepEqual([...failing].sort(), [...NOT_IN_FORMAT].sort());
});

test("a generic SKILL.md reports every field the author must write and everything it could not map", () => {
  const generic = [
    "---",
    "name: pdf-form-filling",
    "description: Fill PDF forms from structured data.",
    "allowed-tools: Bash, Read",
    "---",
    "",
    "# PDF form filling",
    "",
    "## Instructions",
    "",
    "Read the form fields, then write values.",
    "",
    "## Examples",
    "",
    "Fill a W-9.",
    "",
  ].join("\n");
  const { skill, recovered, missing, unmapped } = parseSkillMd(generic, TODAY);
  assert.equal(skill.slug, "pdf-form-filling");
  assert.equal(skill.id, "skl-pdf-form-filling");
  assert.equal(skill.name, "PDF form filling");
  assert.deepEqual(recovered, ["name", "slug", "description"]);
  for (const field of ["purpose", "procedure", "validation", "failure_modes", "risk_level", ...NOT_IN_FORMAT]) {
    assert.ok(missing.includes(field), `${field} should be reported missing`);
    assert.ok(!skillFileSchema.safeParse({ skill }).success);
  }
  assert.deepEqual(unmapped, [
    'frontmatter "allowed-tools"',
    'section "## Instructions"',
    'section "## Examples" (not in the exported shape)',
  ]);
});

test("a file without frontmatter has no slug and reports it", () => {
  const { skill, missing } = parseSkillMd("# Just a heading\n\nSome prose.\n", TODAY);
  assert.equal(skill.slug, "");
  assert.ok(missing.includes("slug"));
  assert.ok(missing.includes("id"));
});
