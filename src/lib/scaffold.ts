/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

import { stringify } from "yaml";
import type { LayerId } from "./schema";

/** The slug pattern from the canonical schema, repeated here so the scaffold can reject early. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

/** Every prose placeholder starts with this, so an unedited field is easy to find. */
export const PLACEHOLDER = "TODO:";

export interface ScaffoldOptions {
  category: string;
  layer: LayerId;
  /** ISO date (YYYY-MM-DD) used for created_at and updated_at. */
  date: string;
}

/** "my-new_skill" → "My New Skill". */
export function titleFromSlug(slug: string): string {
  return slug
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * The minimal valid skeleton from docs/SKILL_AUTHORING.md, for a new slug.
 *
 * Structural fields are filled in (id, version, empty relationship arrays,
 * timestamps); every prose field is a `TODO:` placeholder. Nothing here
 * invents a purpose, procedure or validation rule: that is the author's job.
 */
export function scaffoldSkill(slug: string, options: ScaffoldOptions): string {
  const timestamp = `${options.date}T00:00:00Z`;
  const todo = (what: string) => `${PLACEHOLDER} ${what}`;
  const skill = {
    id: `skl-${slug}`,
    name: titleFromSlug(slug),
    slug,
    version: "1.0.0",
    category: options.category,
    layer: options.layer,
    domain: null,
    description: todo("one sentence a reader can scan in a list of skills."),
    purpose: todo("the failure that happens without this skill, stated concretely."),
    trigger: todo("the situation an agent is in when it should reach for this."),
    inputs: [
      {
        name: "subject",
        required: true,
        type: "string",
        description: todo("what the skill operates on, and what it is used for downstream."),
      },
    ],
    prerequisites: [],
    tools: [],
    dependencies: [],
    procedure: [
      { step: todo("first step"), description: todo("how the first move is made.") },
      { step: todo("second step"), description: todo("how the result is assembled.") },
    ],
    decision_rules: [],
    outputs: [
      {
        name: "result",
        type: "object",
        description: todo("what comes out, in terms a consumer can rely on."),
      },
    ],
    validation: [{ check: todo("a property of the output a third party can check.") }],
    failure_modes: [
      {
        failure: todo("something that has actually gone wrong here."),
        mitigation: todo("a change to the procedure that prevents it."),
      },
    ],
    escalation: [],
    examples: [],
    related_skills: { prerequisites: [], complementary: [], successors: [], related: [] },
    complexity: "intermediate",
    build_speed: 2,
    shareability: 2,
    maturity: "experimental",
    tags: [],
    author: todo("your name"),
    license: "MIT",
    risk_level: "low",
    required_permissions: [],
    restricted_actions: [],
    created_at: timestamp,
    updated_at: timestamp,
  };
  return stringify({ skill }, { lineWidth: 0 });
}
