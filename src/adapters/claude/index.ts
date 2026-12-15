import type { Manifest } from "../../manifest/schema.js";
import type { GenerationPlan, PlannedFile } from "../../planner/build-plan.js";
import { renderSkill } from "../../render/skill.js";
import { formatJson } from "../../utils/json.js";
import type { Adapter, RenderedFile, SupportResult } from "../types.js";
import {
  buildFrameworkGuidance,
  buildLanguageGuidance,
  describeLanguage,
  describeProjectType,
} from "../project-context.js";

function supports(manifest: Manifest): SupportResult {
  return {
    supported: manifest.targets.claude,
    issues: manifest.targets.claude
      ? []
      : [
          {
            severity: "warning",
            code: "claude_target_disabled",
            message: "Claude output is disabled in the manifest targets.",
          },
        ],
  };
}

function plan(_manifest: Manifest, generationPlan: GenerationPlan): PlannedFile[] {
  return generationPlan.files.filter((file) => file.target === "claude");
}

function renderInstructions(manifest: Manifest): string {
  const enabledTargets = Object.entries(manifest.targets)
    .filter(([, enabled]) => enabled)
    .map(([target]) => target);

  const sections = [
    `# ${manifest.project.name}`,
    ``,
    `## Project`,
    ``,
    `- **Name:** ${manifest.project.name}`,
    `- **Type:** ${describeProjectType(manifest)}`,
    `- **Framework:** ${manifest.project.framework}`,
    `- **Language:** ${describeLanguage(manifest)}`,
    `- **Targets:** ${enabledTargets.join(", ")}`,
    ``,
  ];

  if (manifest.conventions.accessibility || manifest.conventions.responsive) {
    sections.push(`## Conventions`, ``);
    if (manifest.conventions.accessibility) {
      sections.push(`- Accessibility is required. Use semantic HTML and ARIA attributes.`);
    }
    if (manifest.conventions.responsive) {
      sections.push(`- Responsive layouts are required.`);
    }
    if (manifest.conventions.authModel && manifest.conventions.authModel !== "none") {
      sections.push(`- Auth model: ${manifest.conventions.authModel}`);
    }
    sections.push(``);
  }

  sections.push(
    `## Language and Framework`,
    ``,
    ...buildLanguageGuidance(manifest).map((rule) => `- ${rule}`),
    ...buildFrameworkGuidance(manifest).map((rule) => `- ${rule}`),
    ``,
    `## Coding Style`,
    ``,
    ...manifest.instructions.codingStyle.map((rule) => `- ${rule}`),
    ``,
    `## Review Rules`,
    ``,
    ...manifest.instructions.reviewRules.map((rule) => `- ${rule}`),
    ``,
  );

  if (manifest.generated.skills || manifest.generated.agents) {
    sections.push(`## Workspace Structure`, ``);
    if (manifest.generated.skills) {
      sections.push(`- \`skills/\` — Reusable skill files for specialized implementation tasks.`);
    }
    if (manifest.generated.agents) {
      sections.push(`- \`agents/\` — Agent definitions for delegated, role-based work.`);
    }
    sections.push(``);
  }

  return `${sections.join("\n")}\n`;
}

const AGENT_DESCRIPTIONS: Record<string, { role: string; focus: string }> = {
  "ui-builder": {
    role: "Build and refine UI components following the project's design system and conventions.",
    focus: "Component structure, styling, responsive behavior, and accessibility.",
  },
  "data-integrator": {
    role: "Connect UI components to data sources with proper caching, error handling, and state management.",
    focus: "API integration, data transformation, loading states, and cache invalidation.",
  },
  "table-specialist": {
    role: "Build and optimize data tables with sorting, filtering, pagination, and row interactions.",
    focus: "Table performance, column configuration, virtualization, and keyboard navigation.",
  },
  "chart-specialist": {
    role: "Build charts and data visualizations with responsive sizing and accessible labels.",
    focus: "Chart configuration, data transformation, tooltip behavior, and color accessibility.",
  },
  "form-builder": {
    role: "Build forms with schema-driven validation, error display, and multi-step flows.",
    focus: "Validation rules, field dependencies, submission handling, and accessible error messaging.",
  },
  "qa-reviewer": {
    role: "Review code for correctness, accessibility, performance, and adherence to project conventions.",
    focus: "Code review, test coverage gaps, edge-case identification, and documentation quality.",
  },

  // --- Web-App Agents ---
  "state-architect": {
    role: "Design and manage application state architecture including global, route, and component state.",
    focus: "State boundaries, data flow, caching strategy, and sync/async state transitions.",
  },
  "api-integrator": {
    role: "Connect frontend components to API endpoints with proper error handling and loading states.",
    focus: "Data fetching patterns, response typing, cache invalidation, and offline resilience.",
  },
  "auth-specialist": {
    role: "Implement and review authentication and authorization flows across the application.",
    focus: "Token management, session handling, route guards, and permission checks.",
  },
  "test-writer": {
    role: "Write and maintain automated tests that protect critical user flows and edge cases.",
    focus: "Test strategy, coverage of failure paths, and integration with CI pipelines.",
  },

  // --- API-Service Agents ---
  "api-designer": {
    role: "Design API resources, endpoints, and contracts that are consistent and easy to consume.",
    focus: "Resource naming, HTTP semantics, versioning, pagination, and error shapes.",
  },
  "data-layer-builder": {
    role: "Build and optimize the data access layer including queries, migrations, and connection pooling.",
    focus: "Query performance, schema design, type-safe data access, and migration safety.",
  },
  "error-handler": {
    role: "Design and implement error handling strategies across the service.",
    focus: "Error classification, structured logging, user-facing vs internal errors, and retry policies.",
  },
  "devops-reviewer": {
    role: "Review infrastructure, deployment config, and observability setups for production readiness.",
    focus: "Container config, health checks, logging, alerting, and environment management.",
  },

  // --- Library / CLI / Mobile Agents ---
  "docs-writer": {
    role: "Write and maintain technical documentation including API references, guides, and examples.",
    focus: "API docs, usage examples, changelog writing, and keeping docs in sync with code.",
  },
  "cli-designer": {
    role: "Design CLI command surfaces that are intuitive, consistent, and self-documenting.",
    focus: "Command names, flag naming conventions, help text quality, and error messaging.",
  },
};

const KNOWN_ACRONYMS: Record<string, string> = { qa: "QA", api: "API", ui: "UI" };
function titleCase(token: string): string {
  return KNOWN_ACRONYMS[token.toLowerCase()] ?? `${token.charAt(0).toUpperCase()}${token.slice(1)}`;
}

function renderAgent(agentName: string, manifest: Manifest): string {
  const desc = AGENT_DESCRIPTIONS[agentName];
  const title = agentName.split("-").map(titleCase).join(" ");

  const sections = [
    `---`,
    `name: ${agentName}`,
    `description: ${JSON.stringify(desc?.role ?? `Specialized agent for ${manifest.project.name}.`)}`,
    `---`,
    ``,
    `# ${title}`,
    ``,
    ...(desc
      ? [`## Role`, ``, desc.role, ``, `## Focus`, ``, desc.focus, ``]
      : [`An agent for ${manifest.project.name}.`, ``]),
    `## Project Context`,
    ``,
    `- Framework: ${manifest.project.framework}`,
    `- Project type: ${describeProjectType(manifest)}`,
    `- Language: ${describeLanguage(manifest)}`,
    ``,
    `## Review Rules`,
    ``,
    ...manifest.instructions.reviewRules.map((rule) => `- ${rule}`),
    ``,
  ];

  return `${sections.join("\n")}\n`;
}

function renderMarkdownForPath(file: PlannedFile, manifest: Manifest): string {
  if (file.path === ".claude/CLAUDE.md") {
    return renderInstructions(manifest);
  }

  if (file.path.endsWith("/SKILL.md")) {
    return renderSkill(file.path, manifest);
  }

  if (file.path.includes("/agents/")) {
    const agentName = file.path.split("/").pop()?.replace(".md", "") ?? "agent";
    return renderAgent(agentName, manifest);
  }

  if (file.path === ".claude/settings.local.json") {
    return formatJson({});
  }

  return formatJson({
    generatedBy: "agenv",
    project: manifest.project.name,
  });
}

function render(file: PlannedFile, manifest: Manifest): RenderedFile {
  return {
    path: file.path,
    trustSensitive: file.trustSensitive,
    content: renderMarkdownForPath(file, manifest),
  };
}

export const claudeAdapter: Adapter = {
  id: "claude",
  supports,
  plan,
  render,
};
