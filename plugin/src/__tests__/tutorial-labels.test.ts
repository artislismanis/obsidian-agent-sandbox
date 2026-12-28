/** The first-task tutorial names MCP settings by the labels on the settings tab. */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (path: string) => readFileSync(resolve(REPO_ROOT, path), "utf-8");
const TUTORIAL = read("docs/tutorials/first-agent-task.md");
const SETTINGS = read("plugin/src/settings.ts");

const lineWith = (text: string) => TUTORIAL.split("\n").find((l) => l.includes(text)) ?? "";

describe("first-agent-task.md labels", () => {
	it.each([
		["Settings → Agent Sandbox → MCP", ["Escalations", "Vault-wide writes", "Reviewed"]],
		["MCP tools don't work from Claude", ["Enable MCP server"]],
		["Review modal doesn't appear", ["Vault-wide writes", "Reviewed"]],
	])("%s", (anchor, labels) => {
		for (const label of labels) {
			expect(lineWith(anchor)).toContain(label);
			expect(SETTINGS).toContain(`"${label}"`);
		}
	});
});
