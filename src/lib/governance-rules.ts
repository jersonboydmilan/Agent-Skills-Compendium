/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

import type { Skill } from "./schema";

/**
 * The governance admission rules from CONTRIBUTING.md, as code:
 *
 * - restricted actions are mandatory above low risk: a skill at `medium`,
 *   `high` or `critical` risk must state what it may not do;
 * - permissions are scoped narrowly: `web.read`, not `web.*`.
 *
 * Returns one message per violation, without the slug, so callers can prefix
 * it in their own reporting shape. An empty array means the skill is admitted.
 */
export function governanceViolations(
  skill: Pick<Skill, "risk_level" | "restricted_actions" | "required_permissions">,
): string[] {
  const violations: string[] = [];
  if (skill.risk_level !== "low" && skill.restricted_actions.length === 0) {
    violations.push(
      `risk_level "${skill.risk_level}" requires at least one restricted_actions entry`,
    );
  }
  for (const permission of skill.required_permissions) {
    if (permission.includes("*")) {
      violations.push(`required_permissions "${permission}" is a wildcard; scope it narrowly`);
    }
  }
  return violations;
}
