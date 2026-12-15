# agenv

[![npm version](https://img.shields.io/npm/v/agenv-cli.svg)](https://www.npmjs.com/package/agenv-cli)
[![CI](https://github.com/samuelyoo/agenv/actions/workflows/ci.yml/badge.svg)](https://github.com/samuelyoo/agenv/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/agenv-cli.svg)](LICENSE)

Generate project instructions, Agent Skills and MCP configuration from one reviewable `ai-workspace.json`. Use the same conventions in Codex, GitHub Copilot, Claude Code, Cursor and Windsurf.

## Quick start

Use Node.js 24, or a compatible version (`^20.17.0 || ^22.13.0 || >=23.5.0`). In a new project, run the following commands.

```bash
npm install -g agenv-cli@3
agenv --version
agenv init --yes
agenv diff --explain
agenv generate
agenv doctor
agenv diff
```

Check the detected project type in `ai-workspace.json` before generation. After generation, expect zero creates and updates. Review any skipped files. Keep a clean working tree since agenv can replace generated files and configuration. Replacements made by `generate` are backed up in `.agenv-backups/`.

**Upgrading from 2.x?** Keep your existing manifest. Run `agenv import` to inspect existing files, then review `agenv diff --explain` before running `agenv generate`. Claude instructions moved to `.claude/CLAUDE.md` and MCP configuration now uses host-specific paths. Review [the migration notes](https://github.com/samuelyoo/agenv/blob/main/doc/release-readiness.md#2x-to-30-migration) before removing any legacy files.

## Reuse Agent Skills across projects

For a new API project, use this setup instead of the default initialization above.

```bash
agenv init --yes --project-type api-service --setup-mode skills --targets codex,copilot,claude
agenv diff --explain
agenv generate
agenv doctor
```

Codex and Copilot share `.agents/skills/design-api-endpoints/SKILL.md`. Claude Code gets the same instructions in `.claude/skills/design-api-endpoints/SKILL.md`. Each skill includes when to use it, a workflow, deliverables and the project's coding conventions.

Run the same setup in a second API repository to generate skills for its own stack. In a project with a manifest, set `generated.skills` to `true` and `setup.mode` to `"skills"` or `"full"`, then preview and regenerate. Commit the shared skill directories with your code. Keep local settings and backups out of version control.

## Commands

| Command | Purpose |
| --- | --- |
| `agenv init` | Inspect a repository and create `ai-workspace.json` |
| `agenv import` | Report on existing AI configuration; add `--write` to create a manifest |
| `agenv generate` | Generate enabled platform files; supports `--dry-run`, `--watch`, and filters |
| `agenv diff --explain` | Preview changes and show why each file is planned |
| `agenv doctor` | Validate the manifest, generated files, and platform configuration |
| `agenv audit` | Check MCP trust, environment variables, pack provenance, and file ownership |
| `agenv add pack <id>` | Add a built-in reusable policy pack |
| `agenv add preset <id>` | Add a verified MCP preset |
| `agenv install` | Resolve packs and write `ai-workspace.lock` |
| `agenv pack <dir>` | Validate a local pack |
| `agenv templates list` | List starter templates |
| `agenv update` | Update the global CLI from npm |

Use `agenv <command> --help` for the complete flag reference.

## Supported projects

- Project types: `dashboard`, `web-app`, `api-service`, `full-stack`, `library`, `cli-tool`, `mobile`
- Languages: `ts`, `python`, `go`, `rust`, `java`, `ruby`, `other`
- Frameworks: `react`, `nextjs`, `vite-react`, `express`, `fastify`, `hono`, `koa`, `django`, `flask`, `fastapi`, `gin`, `echo`, `actix`, `axum`, `spring`, `rails`, `none`

Repository inspection reads the matching dependency files, including `package.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, Maven/Gradle files, and `Gemfile`.

## Generated platform files

| Platform | Native output |
| --- | --- |
| Codex | `AGENTS.md` |
| Codex and GitHub Copilot skills | `.agents/skills/<name>/SKILL.md` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Claude Code | `.claude/CLAUDE.md`, `.claude/skills/<name>/SKILL.md`, `.claude/agents/<name>.md`, `.claude/settings.local.json` |
| Cursor | `.cursor/rules/*.mdc` and `.cursor/mcp.json` when MCP is enabled |
| Windsurf | `.windsurf/rules/*.md`; its MCP server list must currently be installed in the user's Windsurf configuration |
| MCP for Claude Code | `.mcp.json` |
| MCP for Codex | `.codex/config.toml` |
| MCP for VS Code/Copilot | `.vscode/mcp.json` |

Agent Skills and Claude agents include the frontmatter their discovery systems require. Cursor and Windsurf rules use language-specific source globs rather than assuming TypeScript.

## MCP presets

The built-in catalog contains only endpoints or packages verified from their current primary documentation:

- Hosted OAuth servers: `github`, `linear`, `sentry`, `notion`, `stripe`
- Maintained reference packages: `filesystem`, `memory`, `sequential-thinking`

agenv renders each client's native schema and environment-variable syntax. Trust and provenance stay in the manifest/audit layer instead of adding unsupported keys to vendor config files. Review every server's permissions before enabling it, especially the write-capable `filesystem` preset.

## Documentation

| Document | Purpose |
| --- | --- |
| [Getting started](doc/getting-started.md) | Contributor setup and project tour |
| [CLI specification](doc/cli-spec.md) | Current command and flag contract |
| [Manifest specification](doc/manifest-spec.md) | Schema v2 fields and normalization |
| [Output map](doc/output-map.md) | Generated destinations and conditions |
| [Release readiness](doc/release-readiness.md) | Versioning, security, and release checks |
| [Product requirements](doc/prd.md) | Historical product design context |
| [Technical requirements](doc/trd.md) | Historical architecture context |

## Development

```bash
npm install
npm run verify
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and [SECURITY.md](SECURITY.md) for private vulnerability reporting.

## License

[MIT](LICENSE)
