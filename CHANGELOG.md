<!--
Agent Skills Compendium
Copyright © 2026 Jerson Boyd Milan
-->

# Changelog

All notable changes to the Agent Skills Compendium are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/), and the
project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Star history chart in the README.
- `validate:content` enforces the governance admission rules: a skill above `low` risk must
  list `restricted_actions`, and `required_permissions` may not contain wildcards (#10).
- `npm run new:skill -- <slug>` scaffolds a new definition from the minimal template (#11).
- Opt-in analytics transport: `registerCollector(fn)` drains the event queue into any
  collector, and `registerBeacon(url)` sends batches when the tab is hidden. Respects Do Not
  Track; no vendor dependency (#15).
- `npm run import:skill -- path/to/SKILL.md` reads a SKILL.md package into
  `content/skills/<slug>.yaml`. Fields the format cannot carry are left failing the schema and
  listed for the author; nothing is invented (#14).

## [0.3.0] — 2026-10-12

### Added

- **Agent fleet** — deploy up to 500 agents against one objective, each carrying a
  skill set drawn from the registry (a primary skill, its prerequisite closure in
  dependency order, and its complements), and inspect every one of them while it
  runs. It is a rehearsal, not an execution: no model is called and no tool is
  invoked. Step durations come from the declared `build_speed` and `complexity`,
  failures are drawn from the skills' own `failure_modes`, recovery uses the
  `mitigation` each one states, an unrecovered failure fires that skill's
  `escalation` rule, and a run only succeeds if every `validation` check passes —
  so a fleet is only ever as good as the definitions it runs. See
  [docs/FLEET.md](docs/FLEET.md).
- Approval gate — agents at or above a configurable risk level are held before they
  run, and the fleet pauses and says it is waiting on a person. An agent's risk is
  the highest in its whole skill set, not just its primary skill. An approval lifts
  a gate pause but never an operator pause.
- `/fleet` — mission control: a swarm grid of every agent coloured by status
  (keyboard-navigable with a single tab stop), a roster view with per-agent
  progress, status filters, operator controls, a live feed, and a detail panel
  showing one agent's whole run with the failure modes it hit beside the
  mitigations its definitions prescribe.
- Seven fleet routes — `POST /api/fleet`, `GET /api/fleet`, `GET /api/fleet/:id`,
  `GET /api/fleet/:id/agents`, `GET /api/fleet/:id/agents/:agentId`,
  `GET /api/fleet/:id/stream` (server-sent events) and
  `POST /api/fleet/:id/control`. Documented at `/api-reference` from the same route
  list the registry routes use.
- Deterministic replay — the same seed, size, strategy and registry produce the same
  fleet: the same agents, shards, failures and outcomes. Each agent's run is decided
  before it starts, so the scheduler controls when a transition becomes visible,
  never what it is.
- Agent status colour tokens, held to WCAG AA against every surface in both themes.

### Changed

- `/api-reference` states that the `/api/fleet` routes are the one exception to the
  caching convention, being live state held in process memory.
- Next 16.4.0, React 19.3.0, Zod 4, yaml 2.9.1, sharp 0.35.5 and the Node toolchain
  brought current, including fixes for `brace-expansion` and `source-map-js`.
- Dependabot ignores major bumps of `eslint` and `typescript`. Both were tested
  against the real tree and both fail on a transitive dependency of
  `eslint-config-next` rather than on anything here: `eslint-plugin-react@7.37.5`
  still calls `context.getFilename()`, which ESLint 10 removed, and
  `typescript-eslint` refuses to load against TS 7 even though `tsc 7` typechecks
  and builds this project cleanly. Each ignore records the condition that lifts it.

## [0.2.0] — 2026-09-07

> The first tagged release. Signed with the Ed25519 SSH key configured in
> [0.1.0](#010--2026-09-01); `v0.1.0` remains untagged.

### Added

- Continuous integration: typecheck, lint, content validation and tests on Node
  20 and 22, a production build, and a check that the generated schema has not
  drifted from `src/lib/schema.ts`
- Release workflow — a `v*` tag re-runs the full check against the tag, then
  publishes a GitHub Release with that version's changelog section, every skill
  as a `SKILL.md` bundle, and the generated JSON Schema and YAML schema
- [`docs/SKILL_AUTHORING.md`](docs/SKILL_AUTHORING.md) — field-by-field authoring
  guide, the failure each admission rule prevents, and a complete minimal skill
  that validates as written
- [`RELEASING.md`](RELEASING.md) — release cadence, what a version number means
  for the framework versus for a single skill, and release contents
- [`ROADMAP.md`](ROADMAP.md) — direction and the parts open to contribution
- [`SECURITY.md`](SECURITY.md) — private vulnerability reporting, scope, and the
  threat model: definitions are untrusted input to an agent
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) — Contributor Covenant 2.1
- Issue forms for bug reports, skill proposals and enhancements; the skill
  proposal form asks for validation criteria, failure modes and escalation, so
  an entry that is really a prompt is visible before review
- Pull request template, `CODEOWNERS`, and a grouped Dependabot policy for npm
  and GitHub Actions
- Worked examples in the README: the anatomy of a real definition, filtered and
  graph queries against the API with their actual responses, driving an agent
  from a definition, a shareable composition link, and `SKILL.md` export

- Test suite (`npm test`) covering search scoring and filtering, relationship
  resolution and ordering, export round-tripping, and registry integrity
- `npm run check` — typecheck, lint, content validation and tests in one command
- `GET /api/schema` — the canonical JSON Schema, so a definition can be
  validated without cloning the repository
- Collapsible filter panel on the skill registry below the `lg` breakpoint
- Active-section marking in the primary navigation
- Empty states for a category or layer with no published skills, and a
  clear-all-filters action in the registry's no-results state

### Changed

- Next 15.5.4 → 16.3.4, which carries fixes for two critical advisories
  (unauthenticated RCE on Windows-hosted servers, and RCE in the image
  optimization API when AVIF is used). `eslint-config-next` 16 publishes flat
  config directly, so the eslintrc compatibility layer and `@eslint/eslintrc`
  are gone
- The search dialog resets its query and highlighted row in the interactions
  that open and close it, rather than in an effect keyed on `open`, so opening
  costs one render instead of two
- `CONTRIBUTING.md` expanded: local setup, the commands CI runs, branch and
  commit conventions, what review looks for, and where a first contribution is
  most useful
- The composer keeps its selection and workflow name in the address bar, so a
  composition survives a refresh and can be shared as a link
- "Compose with this skill" now opens the composer with that skill selected
- The skill page's table of contents is derived from the sections actually
  rendered, so a definition with empty optional sections has no dead anchors
- The header search index no longer carries `purpose` or duplicated name and
  slug text, cutting roughly a quarter off the transferred weight of every
  page; the dialog offers a full-registry search for anything it does not match
- `--color-ink-faint` darkened in both themes so every text token meets
  WCAG AA 4.5:1 on every surface
- `/api/skills` returns 400 naming the accepted values when a closed-vocabulary
  filter is misspelled, instead of an empty result set
- `npm run lint` runs ESLint against a flat config instead of prompting for
  interactive setup
- Content is re-read per request in development, so a YAML edit no longer
  requires a server restart

### Fixed

- The skill page's link to the export endpoint replaced the page with raw YAML
  instead of opening it alongside
- `GET /api/search?limit=` with a value below 1 silently dropped results off the
  end of the list rather than returning the default page size
- The search dialog now traps focus, locks background scrolling, restores focus
  on close, and exposes combobox semantics to assistive technology
- Copy actions in the composer and on skill pages report success, and explain
  the fallback when the browser refuses clipboard access
- Skill pages no longer render an empty Tools panel when a definition declares
  no tools
- The 404 page has its own title and is excluded from indexing

## [0.1.0] — 2026-09-01

> Published to GitHub on 2026-09-01 but never tagged, because commit signing was
> not yet configured. It was configured later in the same release cycle, and
> tagging begins at [0.2.0](#020--2026-09-07). No `v0.1.0` tag exists.

### Added

- Canonical Agent Skill Specification, enforced by a schema validator
- Five-layer capability architecture (L1 Cognitive, L2 Knowledge, L3 Action,
  L4 Domain, L5 Agentic), stored as data
- Agent Skills taxonomy: 20 categories, stored as data rather than encoded in
  the application
- Initial skill registry: 76 fully specified skills across all 20 categories
- Normalized tool registry: 49 tools referenced by skills by identifier
- Skill relationship model — prerequisite, complementary, successor, related —
  with referential integrity enforced across the registry
- `SkillRepository` interface with a file-backed implementation, so the storage
  backend can be replaced without changing pages or routes
- Content validator (`npm run validate:content`) enforcing schema conformance,
  slug/filename agreement, unique identifiers, and resolution of every
  category, layer, tool and skill-to-skill reference
- Web application: homepage, skill registry with search and seven filter
  facets, skill detail pages, category pages, layer pages
- Skill composer: prerequisite resolution, execution ordering, aggregation of
  required permissions, tools and risk level, and workflow specification export
- Machine interface: read API over skills, categories, layers, search, skill
  relationships, and YAML/JSON export
- Round-trippable YAML export — an exported definition re-validates against the
  schema unchanged
- SEO surface: unique routes for every skill, category and layer, plus sitemap
  and robots
- Typed analytics event surface (queued client-side; no collector wired)
- Node-link logo rendered as inline SVG, themed via `currentColor`, with
  stroke weight derived from render size; matching favicon
- Interface screenshots in `docs/screenshots/`, captured at 1440w @2x against
  a production build, referenced from the README
- Skill evaluation framework: nine scored dimensions, validity conditions for a
  reportable result, and a deployment bar, with a machine-readable result schema
- Skill governance framework: risk classification, permission scoping,
  human-approval triggers, audit, escalation and data-handling requirements,
  with a runtime-enforceable policy schema
- Portable schema artifacts (`schema/skill.schema.json`, `.yaml`) generated from
  the canonical zod definition and self-tested against all 76 skills
- `SKILL.md` package exporter, rendering every skill into a portable packaging
  format without introducing a second source of truth
- Interoperability documentation positioning the project relative to tool
  protocols, packaging formats and agent runtimes
- `/api-reference` page documenting all seven endpoints with parameters,
  response shapes and working examples, rendered from a single route definition
  so the documentation cannot drift from the API
- README sections covering ecosystem position and what the project is not
- Authorship and provenance documentation

### Fixed

- Footer API links used `next/link`, which prefetches on hover and on viewport
  entry, firing real requests against four endpoints just from scrolling the
  footer into view; and their screen-reader hints polluted the page's text
  content, which matters on a site meant to be read by agents

- Registry filter input could be clipped by the CLEAR control, truncating its
  placeholder text; the input now shrinks correctly within its row
- Header logo stroke rendered as a 0.22px hairline, because a fixed stroke in
  the 200-unit viewBox does not survive scaling down to header size
- Header logo sat 7.6px above the wordmark: the link used baseline alignment,
  and an inline SVG's baseline is its bottom edge rather than a text baseline
- Header logo recoloured from the accent to the ink token, so it matches the
  wordmark and inverts correctly in dark mode

### Changed

- Commit and tag signing enabled using an Ed25519 SSH key, configured
  repository-local so no global Git configuration was modified. Signatures
  verify locally via `gpg.ssh.allowedSignersFile`.

- Licensing unified on MIT. The skill schema previously defaulted the per-skill
  `license` field to `CC-BY-4.0`, which propagated into all 76 definitions and
  contradicted the repository's MIT LICENSE. The schema default and every
  definition now read MIT.

### Known limitations

- Skill execution is out of scope for this release; the data model does not
  preclude it
- Commits before this point are unsigned; they were not rewritten, because
  re-signing published history would change every commit SHA
- Typography uses system font stacks rather than a licensed webface

[0.3.0]: https://github.com/jersonboydmilan/Agent-Skills-Compendium/releases/tag/v0.3.0
[0.2.0]: https://github.com/jersonboydmilan/Agent-Skills-Compendium/releases/tag/v0.2.0
