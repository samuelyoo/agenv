import { describeLanguage, describeProjectType } from "../adapters/project-context.js";
import type { Manifest } from "../manifest/schema.js";
import { PROMPT_TEMPLATE_DEFINITIONS } from "./prompt-templates.js";

export function renderSkill(path: string, manifest: Manifest): string {
  const name = path.split("/").at(-2);
  const template = name && PROMPT_TEMPLATE_DEFINITIONS[name];
  if (!template) throw new Error(`Missing skill template for ${path}`);

  return [
    "---",
    `name: ${name}`,
    `description: ${JSON.stringify(`${template.goal} ${template.useWhen}`)}`,
    "---",
    "",
    `# ${template.title}`,
    "",
    "## Goal",
    "",
    template.goal,
    "",
    "## When to Use",
    "",
    template.useWhen,
    "",
    "## Project Context",
    "",
    `- Framework: ${manifest.project.framework}`,
    `- Project type: ${describeProjectType(manifest)}`,
    `- Language: ${describeLanguage(manifest)}`,
    "",
    "## Workflow",
    "",
    ...template.focusAreas.map((step, i) => `${i + 1}. ${step}`),
    "",
    "## Deliverables",
    "",
    ...template.deliverables.map((item) => `- ${item}`),
    "",
    "## Coding Style",
    "",
    ...manifest.instructions.codingStyle.map((rule) => `- ${rule}`),
    "",
  ].join("\n");
}
