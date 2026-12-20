import { describe, it, expect } from "vitest";
import { isDockerAvailable, isImageBuilt, containerExec } from "./helpers";

const SKIP_NO_IMAGE = !isDockerAvailable() || !isImageBuilt();

const SCRIPT = "/workspace/.claude/scripts/statusline.sh";

describe.skipIf(SKIP_NO_IMAGE)("status line", () => {
	it("keeps each figure under its own label when context use is null", () => {
		const input = JSON.stringify({
			model: { display_name: "Opus" },
			context_window: {
				used_percentage: null,
				total_input_tokens: 0,
				total_output_tokens: 0,
			},
			rate_limits: { five_hour: { used_percentage: 4, resets_at: 1 } },
		});
		const out = containerExec(`sh -c 'echo "$1" | sh ${SCRIPT}' sh '${input}'`);
		// eslint-disable-next-line no-control-regex
		expect(out.replace(/\x1b\[[0-9;]*m/g, "")).toBe("[Opus] in:0 out:0 5h:4% (now)");
	});
});
