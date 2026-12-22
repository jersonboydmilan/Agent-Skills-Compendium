import { strict as assert } from "node:assert";
import { test } from "node:test";
import { parse } from "yaml";
import { PLACEHOLDER, scaffoldSkill, SLUG_PATTERN, titleFromSlug } from "../src/lib/scaffold";
import { skillFileSchema } from "../src/lib/schema";

const options = { category: "knowledge-management", layer: "L2" as const, date: "2026-12-22" };

test("a scaffolded skill is valid against the schema before any editing", () => {
  const parsed = skillFileSchema.safeParse(parse(scaffoldSkill("my-new-skill", options)));
  assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
  const skill = parsed.data.skill;
  assert.equal(skill.id, "skl-my-new-skill");
  assert.equal(skill.slug, "my-new-skill");
  assert.equal(skill.version, "1.0.0");
  assert.equal(skill.created_at, "2026-12-22T00:00:00Z");
  assert.equal(skill.updated_at, "2026-12-22T00:00:00Z");
  assert.deepEqual(skill.related_skills, {
    prerequisites: [],
    complementary: [],
    successors: [],
    related: [],
  });
});

test("every prose field is a placeholder rather than invented content", () => {
  const { skill } = parse(scaffoldSkill("my-new-skill", options));
  for (const field of ["description", "purpose", "trigger"]) {
    assert.ok(skill[field].startsWith(PLACEHOLDER), `${field} is not a placeholder`);
  }
  assert.ok(skill.validation.every((v: { check: string }) => v.check.startsWith(PLACEHOLDER)));
  assert.ok(skill.procedure.every((p: { step: string }) => p.step.startsWith(PLACEHOLDER)));
});

test("the slug pattern matches the schema's", () => {
  for (const ok of ["my-new-skill", "my_new_skill", "a1"]) assert.ok(SLUG_PATTERN.test(ok), ok);
  for (const bad of ["My-Skill", "my--skill", "-skill", "skill-", "my skill"]) {
    assert.ok(!SLUG_PATTERN.test(bad), bad);
  }
});

test("names are derived from the slug", () => {
  assert.equal(titleFromSlug("my-new_skill"), "My New Skill");
});
