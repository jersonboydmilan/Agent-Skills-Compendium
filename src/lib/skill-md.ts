/**
 * Agent Skills Compendium
 * Copyright © 2026 Jerson Boyd Milan
 */

import { parse, stringify } from "yaml";
import type { Skill } from "./schema";

/**
 * SKILL.md is a packaging format: YAML frontmatter plus a rendered body. A
 * definition here renders into it ({@link renderSkillMd}, used by
 * `npm run export:skills`) and a package can be read back
 * ({@link parseSkillMd}, used by `npm run import:skill`).
 */

function section(title: string, body: string): string {
  return body.trim() ? `## ${title}\n\n${body.trim()}\n\n` : "";
}

export function renderSkillMd(skill: Skill): string {
  // Frontmatter kept deliberately small and conventional, so it is readable by
  // tools that expect a minimal SKILL.md header. The full specification lives
  // in the body and in the canonical YAML.
  const frontmatter = stringify(
    {
      name: skill.slug,
      description: skill.description,
      version: skill.version,
      category: skill.category.replace(/-/g, "_"),
      layer: skill.layer,
      risk: skill.risk_level,
      license: skill.license,
      author: skill.author,
    },
    { lineWidth: 100 },
  );

  let md = `---\n${frontmatter}---\n\n# ${skill.name}\n\n> ${skill.description}\n\n`;
  md += `<!-- Generated from content/skills/${skill.slug}.yaml — do not edit. -->\n\n`;

  md += section("Purpose", skill.purpose);
  md += section("Trigger", skill.trigger);

  md += section(
    "Inputs",
    ["| Name | Type | Required | Description |", "|---|---|---|---|"]
      .concat(
        skill.inputs.map(
          (i) => `| \`${i.name}\` | ${i.type} | ${i.required ? "yes" : "no"} | ${i.description} |`,
        ),
      )
      .join("\n"),
  );

  md += section("Tools", skill.tools.map((t) => `- \`${t}\``).join("\n"));
  md += section("Dependencies", skill.dependencies.map((d) => `- ${d}`).join("\n"));
  md += section(
    "Procedure",
    skill.procedure.map((s, i) => `${i + 1}. **${s.step}** — ${s.description}`).join("\n"),
  );
  md += section(
    "Decision rules",
    skill.decision_rules.map((r) => `- **If** ${r.condition} → ${r.action}`).join("\n"),
  );
  md += section("Outputs", skill.outputs.map((o) => `- \`${o.name}\` (${o.type}) — ${o.description}`).join("\n"));
  md += section("Validation", skill.validation.map((v) => `- [ ] ${v.check}`).join("\n"));
  md += section(
    "Failure modes",
    skill.failure_modes.map((f) => `- **${f.failure}**\n  - Mitigation: ${f.mitigation}`).join("\n"),
  );
  md += section(
    "Escalation",
    skill.escalation.map((e) => `- **When** ${e.condition} → ${e.action}`).join("\n"),
  );
  md += section(
    "Examples",
    skill.examples
      .map(
        (e) =>
          `### ${e.title}\n\n\`\`\`yaml\n${stringify({ input: e.input, output: e.output }).trim()}\n\`\`\``,
      )
      .join("\n\n"),
  );

  const rel = skill.related_skills;
  const relLines = [
    rel.prerequisites.length ? `- **Depends on:** ${rel.prerequisites.map((s) => `\`${s}\``).join(", ")}` : "",
    rel.successors.length ? `- **Can precede:** ${rel.successors.map((s) => `\`${s}\``).join(", ")}` : "",
    rel.complementary.length ? `- **Composes with:** ${rel.complementary.map((s) => `\`${s}\``).join(", ")}` : "",
    rel.related.length ? `- **Related:** ${rel.related.map((s) => `\`${s}\``).join(", ")}` : "",
  ].filter(Boolean);
  md += section("Related skills", relLines.join("\n"));

  md += section(
    "Governance",
    [
      `- **Risk level:** ${skill.risk_level}`,
      `- **Required permissions:** ${skill.required_permissions.map((p) => `\`${p}\``).join(", ") || "none"}`,
      `- **Restricted actions:**`,
      ...(skill.restricted_actions.length
        ? skill.restricted_actions.map((a) => `  - ${a}`)
        : ["  - none declared"]),
    ].join("\n"),
  );

  md += `---\n\nAgent Skills Compendium · © 2026 Jerson Boyd Milan · ${skill.license}\n`;
  return md;
}

/**
 * Fields a SKILL.md package cannot carry. On import they are written as values
 * that fail the schema (empty string, empty list, null), so `validate:content`
 * rejects the file until an author supplies them.
 */
export const NOT_IN_FORMAT = [
  "complexity",
  "build_speed",
  "shareability",
  "maturity",
] as const;

/** Body sections the exporter writes, and therefore the importer reads. */
export const KNOWN_SECTIONS = [
  "Purpose",
  "Trigger",
  "Inputs",
  "Tools",
  "Dependencies",
  "Procedure",
  "Decision rules",
  "Outputs",
  "Validation",
  "Failure modes",
  "Escalation",
  "Examples",
  "Related skills",
  "Governance",
] as const;

/** Required fields with no default: if the package does not supply them, the author must. */
const REQUIRED = [
  "name",
  "slug",
  "version",
  "category",
  "layer",
  "description",
  "purpose",
  "trigger",
  "inputs",
  "procedure",
  "outputs",
  "validation",
  "failure_modes",
  "risk_level",
] as const;

export interface SkillMdImport {
  /** The `skill:` document. Fields the package could not supply fail the schema. */
  skill: Record<string, unknown>;
  /** Fields recovered from the package. */
  recovered: string[];
  /** Fields the author must write before the definition validates. */
  missing: string[];
  /** Body sections and frontmatter keys that were not recognised, and so were not imported. */
  unmapped: string[];
}

const FRONTMATTER_KEYS = ["name", "description", "version", "category", "layer", "risk", "license", "author"];

/** The field(s) each known section fills, to spot a section whose content could not be read. */
const SECTION_FIELDS: Record<string, string | string[]> = {
  Purpose: "purpose",
  Trigger: "trigger",
  Inputs: "inputs",
  Tools: "tools",
  Dependencies: "dependencies",
  Procedure: "procedure",
  "Decision rules": "decision_rules",
  Outputs: "outputs",
  Validation: "validation",
  "Failure modes": "failure_modes",
  Escalation: "escalation",
  Examples: "examples",
  "Related skills": "related_skills",
  Governance: ["risk_level", "required_permissions", "restricted_actions"],
};

const RELATION_LABELS: Record<string, keyof Skill["related_skills"]> = {
  "Depends on": "prerequisites",
  "Can precede": "successors",
  "Composes with": "complementary",
  Related: "related",
};

const codeList = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const bullets = (body: string) =>
  body
    .split("\n")
    .filter((l) => l.startsWith("- "))
    .map((l) => l.slice(2));

function splitOnce(text: string, separator: string): [string, string] | null {
  const at = text.indexOf(separator);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + separator.length)];
}

function splitFrontmatter(text: string): { meta: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta = parse(match[1]);
  return {
    meta: meta && typeof meta === "object" ? (meta as Record<string, unknown>) : {},
    body: text.slice(match[0].length),
  };
}

/** `## Title` sections, in order. The exporter's closing `---` footer is dropped. */
function splitSections(body: string): { title: string | null; sections: Map<string, string> } {
  const sections = new Map<string, string>();
  const title = /^# (.+)$/m.exec(body)?.[1]?.trim() ?? null;
  const parts = body.split(/^## /m).slice(1);
  for (const part of parts) {
    const newline = part.indexOf("\n");
    const heading = (newline < 0 ? part : part.slice(0, newline)).trim();
    let content = newline < 0 ? "" : part.slice(newline + 1);
    content = content.replace(/\n---\n[\s\S]*$/, "\n");
    sections.set(heading, content.trim());
  }
  return { title, sections };
}

function parseInputs(body: string) {
  return body
    .split("\n")
    .filter((l) => l.startsWith("| `"))
    .map((line) => {
      const cells = line.slice(1, -1).split(" | ");
      const [name, type, required, ...description] = cells;
      return {
        name: name.trim().replace(/^`|`$/g, ""),
        required: required.trim() === "yes",
        type: type.trim(),
        description: description.join(" | ").trim(),
      };
    });
}

function parseProcedure(body: string) {
  return body
    .split("\n")
    .map((l) => /^\d+\. \*\*(.+?)\*\* — ([\s\S]*)$/.exec(l))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ step: m[1], description: m[2] }));
}

function parseArrowList(body: string, lead: string) {
  return bullets(body)
    .filter((b) => b.startsWith(`**${lead}** `))
    .map((b) => splitOnce(b.slice(lead.length + 5), " → "))
    .filter((p): p is [string, string] => p !== null)
    .map(([condition, action]) => ({ condition, action }));
}

function parseOutputs(body: string) {
  return bullets(body)
    .map((b) => /^`([^`]+)` \((.+?)\) — ([\s\S]*)$/.exec(b))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ name: m[1], type: m[2], description: m[3] }));
}

function parseFailureModes(body: string) {
  const modes: { failure: string; mitigation: string }[] = [];
  for (const line of body.split("\n")) {
    const failure = /^- \*\*([\s\S]+)\*\*$/.exec(line);
    if (failure) modes.push({ failure: failure[1], mitigation: "" });
    const mitigation = /^ {2}- Mitigation: ([\s\S]*)$/.exec(line);
    if (mitigation && modes.length) modes[modes.length - 1].mitigation = mitigation[1];
  }
  return modes;
}

function parseExamples(body: string) {
  return body
    .split(/^### /m)
    .slice(1)
    .map((chunk) => {
      const newline = chunk.indexOf("\n");
      const title = chunk.slice(0, newline).trim();
      const yaml = /```yaml\n([\s\S]*?)\n```/.exec(chunk)?.[1] ?? "";
      const doc = (parse(yaml) ?? {}) as { input?: unknown; output?: unknown };
      return { title, input: doc.input ?? {}, output: doc.output ?? {} };
    });
}

function parseRelated(body: string) {
  const related: Skill["related_skills"] = {
    prerequisites: [],
    complementary: [],
    successors: [],
    related: [],
  };
  for (const b of bullets(body)) {
    const m = /^\*\*(.+?):\*\* (.*)$/.exec(b);
    const key = m && RELATION_LABELS[m[1]];
    if (key) related[key] = codeList(m[2]);
  }
  return related;
}

function parseGovernance(body: string) {
  const lines = body.split("\n");
  const risk = /^- \*\*Risk level:\*\* (\S+)/.exec(lines.find((l) => l.includes("Risk level")) ?? "");
  const permissions = lines.find((l) => l.startsWith("- **Required permissions:**")) ?? "";
  const start = lines.findIndex((l) => l.startsWith("- **Restricted actions:**"));
  const restricted =
    start < 0
      ? []
      : lines
          .slice(start + 1)
          .filter((l) => l.startsWith("  - "))
          .map((l) => l.slice(4))
          .filter((a) => a !== "none declared");
  return {
    risk_level: risk?.[1],
    required_permissions: codeList(permissions),
    restricted_actions: restricted,
  };
}

/**
 * Reads a SKILL.md package back into a registry definition.
 *
 * Recovers the frontmatter and every section the exporter writes. Never
 * invents what the format cannot carry: those fields, and any required field a
 * generic SKILL.md leaves out (failure modes, validation, procedure…), are
 * written as values that fail the schema and listed in `missing`.
 */
export function parseSkillMd(text: string, today: string): SkillMdImport {
  const { meta, body } = splitFrontmatter(text.replace(/\r\n/g, "\n"));
  const { title, sections } = splitSections(body);
  const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined);

  const slug = str(meta.name);
  const skill: Record<string, unknown> = {
    id: slug ? `skl-${slug}` : "",
    name: title ?? "",
    slug: slug ?? "",
    version: str(meta.version) ?? "",
    category: str(meta.category)?.replace(/_/g, "-") ?? "",
    layer: str(meta.layer) ?? "",
    domain: null,
    description: str(meta.description) ?? "",
    purpose: sections.get("Purpose") ?? "",
    trigger: sections.get("Trigger") ?? "",
    inputs: parseInputs(sections.get("Inputs") ?? ""),
    prerequisites: [],
    tools: codeList(sections.get("Tools") ?? ""),
    dependencies: bullets(sections.get("Dependencies") ?? ""),
    procedure: parseProcedure(sections.get("Procedure") ?? ""),
    decision_rules: parseArrowList(sections.get("Decision rules") ?? "", "If"),
    outputs: parseOutputs(sections.get("Outputs") ?? ""),
    validation: bullets(sections.get("Validation") ?? "")
      .filter((b) => b.startsWith("[ ] "))
      .map((b) => ({ check: b.slice(4) })),
    failure_modes: parseFailureModes(sections.get("Failure modes") ?? ""),
    escalation: parseArrowList(sections.get("Escalation") ?? "", "When"),
    examples: parseExamples(sections.get("Examples") ?? ""),
    related_skills: parseRelated(sections.get("Related skills") ?? ""),
    complexity: "",
    build_speed: null,
    shareability: null,
    maturity: "",
    tags: [],
    author: str(meta.author) ?? "",
    license: str(meta.license) ?? "",
    risk_level: str(meta.risk) ?? "",
    required_permissions: [],
    restricted_actions: [],
    created_at: `${today}T00:00:00Z`,
    updated_at: `${today}T00:00:00Z`,
  };

  if (sections.has("Governance")) {
    const governance = parseGovernance(sections.get("Governance")!);
    if (!skill.risk_level && governance.risk_level) skill.risk_level = governance.risk_level;
    skill.required_permissions = governance.required_permissions;
    skill.restricted_actions = governance.restricted_actions;
  }
  // The prerequisite list is carried only as the "Depends on" relation.
  skill.prerequisites = [...(skill.related_skills as Skill["related_skills"]).prerequisites];

  // Optional fields with schema defaults: leave the default rather than an empty value.
  if (!skill.author) delete skill.author;
  if (!skill.license) delete skill.license;

  const empty = (v: unknown): boolean =>
    v === "" ||
    v === null ||
    (Array.isArray(v) && v.length === 0) ||
    (typeof v === "object" && !Array.isArray(v) && Object.values(v).every(empty));
  const missing = [
    ...REQUIRED.filter((field) => empty(skill[field])),
    ...(skill.slug ? [] : ["id"]),
    ...NOT_IN_FORMAT,
  ];
  const recovered = Object.keys(skill).filter(
    (field) =>
      !missing.includes(field) &&
      !["id", "created_at", "updated_at", "domain", "tags", "prerequisites"].includes(field) &&
      !empty(skill[field]),
  );
  const unmapped = [
    ...Object.keys(meta)
      .filter((key) => !FRONTMATTER_KEYS.includes(key))
      .map((key) => `frontmatter "${key}"`),
    ...[...sections.keys()]
      .filter((heading) => !(KNOWN_SECTIONS as readonly string[]).includes(heading))
      .map((heading) => `section "## ${heading}"`),
    // A known heading whose content is not in the exporter's shape parses to nothing.
    ...[...sections.entries()]
      .filter(([heading, content]) => {
        const field = SECTION_FIELDS[heading];
        if (!field || !content) return false;
        const values = Array.isArray(field) ? field.map((f) => skill[f]) : [skill[field]];
        return values.every(empty);
      })
      .map(([heading]) => `section "## ${heading}" (not in the exported shape)`),
  ];
  return { skill, recovered, missing, unmapped };
}
