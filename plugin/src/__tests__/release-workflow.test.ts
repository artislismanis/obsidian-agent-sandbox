/**
 * A release tag must sit on a commit in the history of main. The workflow
 * runs .github/scripts/check-tag-on-main.sh before it builds or publishes.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "../../..");
const SCRIPT = resolve(REPO_ROOT, ".github/scripts/check-tag-on-main.sh");
const WORKFLOW = readFileSync(resolve(REPO_ROOT, ".github/workflows/release.yml"), "utf-8");

const GIT_ENV = {
	...process.env,
	GIT_AUTHOR_NAME: "t",
	GIT_AUTHOR_EMAIL: "t@example.com",
	GIT_COMMITTER_NAME: "t",
	GIT_COMMITTER_EMAIL: "t@example.com",
};

function git(cwd: string, ...args: string[]): string {
	return execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf-8" }).trim();
}

function check(cwd: string, commit: string) {
	return spawnSync("bash", [SCRIPT, "0.2.0", commit], { cwd, env: GIT_ENV, encoding: "utf-8" });
}

describe("check-tag-on-main.sh", () => {
	let dir: string;
	let mainCommit: string;
	let branchCommit: string;
	let clone: string;

	beforeAll(() => {
		dir = mkdtempSync(join(tmpdir(), "tag-check-"));
		const origin = join(dir, "origin");
		clone = join(dir, "clone");
		execFileSync("git", ["init", "-q", "-b", "main", origin], { env: GIT_ENV });
		writeFileSync(join(origin, "a"), "1");
		git(origin, "add", "a");
		git(origin, "commit", "-q", "-m", "one");
		mainCommit = git(origin, "rev-parse", "HEAD");
		git(origin, "checkout", "-q", "-b", "side");
		writeFileSync(join(origin, "b"), "2");
		git(origin, "add", "b");
		git(origin, "commit", "-q", "-m", "side");
		branchCommit = git(origin, "rev-parse", "HEAD");
		git(origin, "checkout", "-q", "main");
		execFileSync("git", ["clone", "-q", origin, clone], { env: GIT_ENV });
		git(clone, "fetch", "-q", "origin", "side");
	});

	afterAll(() => rmSync(dir, { recursive: true, force: true }));

	it("passes when the commit is on main", () => {
		expect(check(clone, mainCommit).status).toBe(0);
	});

	it("fails when the commit is only on another branch", () => {
		const r = check(clone, branchCommit);
		expect(r.status).toBe(1);
		expect(r.stderr).toContain("0.2.0");
		expect(r.stderr).toContain("not on main");
	});

	it("fails when origin/main cannot be found", () => {
		const bare = join(dir, "bare");
		execFileSync("git", ["init", "-q", "-b", "main", bare], { env: GIT_ENV });
		writeFileSync(join(bare, "a"), "1");
		git(bare, "add", "a");
		git(bare, "commit", "-q", "-m", "one");
		const r = check(bare, git(bare, "rev-parse", "HEAD"));
		expect(r.status).toBe(1);
		expect(r.stderr).toContain("origin/main");
	});
});

describe("release.yml", () => {
	const at = (needle: string) => WORKFLOW.indexOf(needle);

	it("fetches full history", () => {
		expect(WORKFLOW).toMatch(/fetch-depth:\s*0/);
	});

	it("runs the check before install, build, signing and publishing", () => {
		const check = at("check-tag-on-main.sh");
		expect(check).toBeGreaterThan(-1);
		for (const later of [
			"npm ci",
			"npm run build",
			"attest-build-provenance",
			"action-gh-release",
		]) {
			expect(check).toBeLessThan(at(later));
		}
	});
});
