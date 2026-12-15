import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Command } from "commander";
import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { registerInitCommand } from "../../src/cli/commands/init.js";
import { runGenerate } from "../../src/cli/commands/generate.js";
import { buildRecommendedManifest } from "../../src/manifest/defaults.js";
import { projectTypeSchema } from "../../src/manifest/schema.js";
import { buildGenerationPlan } from "../../src/planner/build-plan.js";
import { getSkillsForType } from "../../src/planner/output-map.js";
import { renderPlanFiles } from "../../src/render/render-plan.js";

describe("portable Agent Skills", () => {
  it.each(projectTypeSchema.options)("shares one skill set for %s across Codex and Copilot", (projectType) => {
    const manifest = buildRecommendedManifest({
      name: "sample",
      framework: "none",
      projectType,
      generated: { skills: true },
    });
    const files = renderPlanFiles(manifest, buildGenerationPlan(manifest));
    const shared = files.filter((file) => file.path.startsWith(".agents/skills/"));
    expect(shared.map((f) => f.path).sort()).toEqual(
      getSkillsForType(projectType).map((name) => `.agents/skills/${name}/SKILL.md`).sort(),
    );
    for (const file of shared) {
      const name = file.path.split("/")[2];
      const header = parse(file.content.split("---\n")[1]!);
      expect(header.name).toBe(name);
      expect(header.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(header.name.length).toBeLessThanOrEqual(64);
      expect(header.description.length).toBeGreaterThan(0);
      expect(header.description.length).toBeLessThanOrEqual(1024);
      expect(file.content).toContain("## Workflow");
      expect(file.content).toContain("## Deliverables");
      const claude = files.find((f) => f.path === `.claude/skills/${name}/SKILL.md`);
      expect(claude?.content).toBe(file.content);
    }
  });

  it("honors enabled targets, output filters and explicit opt-out", () => {
    const manifest = buildRecommendedManifest({
      name: "sample", framework: "none", generated: { skills: true },
    });
    const shared = (targets: ("copilot" | "codex" | "claude")[]) =>
      buildGenerationPlan(manifest, { targets }).files.some((f) => f.path.startsWith(".agents/"));
    expect(shared(["codex"])).toBe(true);
    expect(shared(["copilot"])).toBe(true);
    expect(shared(["claude"])).toBe(false);
    manifest.targets.codex = false;
    expect(shared(["codex"])).toBe(false);
    expect(shared(["copilot"])).toBe(true);
    manifest.targets.copilot = false;
    expect(shared([])).toBe(false);
    manifest.targets.codex = true;
    manifest.generated.skills = false;
    expect(shared([])).toBe(false);
  });


  it("enables skills via init, regenerates cleanly and skips unowned files", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "agenv-skills-"));
    try {
      const cli = new Command();
      registerInitCommand(cli);
      vi.spyOn(process, "cwd").mockReturnValue(cwd);
      vi.spyOn(process.stdout, "write").mockReturnValue(true);
      await cli.parseAsync(["init", "--yes", "--setup-mode", "skills", "--targets", "copilot",
        "--project-type", "api-service", "--language", "python", "--framework", "fastapi"], { from: "user" });
      vi.restoreAllMocks();
      const skill = ".agents/skills/design-api-endpoints/SKILL.md";
      const first = await runGenerate({ cwd });
      expect(first.plan.files.some((f) => f.path.startsWith(".claude/"))).toBe(false);
      expect(await readFile(join(cwd, skill), "utf8")).toContain("Language: Python");
      const second = await runGenerate({ cwd });
      expect(second.summary.unchanged).toContain(skill);
      await writeFile(join(cwd, skill), "Team instructions");
      const third = await runGenerate({ cwd });
      expect(third.summary).toMatchObject({ skipped: [skill] });
      expect(await readFile(join(cwd, skill), "utf8")).toBe("Team instructions");
    } finally {
      vi.restoreAllMocks();
      await rm(cwd, { recursive: true, force: true });
    }
  });
});
