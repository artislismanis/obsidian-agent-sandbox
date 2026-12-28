# Tutorial: your first agent task

You've got the container running and Claude Code is up in a terminal. Let's use it.

This tutorial walks through three real tasks on a small vault. Each shows a different capability and the MCP tools behind it.

## Setup

Create two notes in your vault:

**`notes/raft.md`**:
```
# Raft Consensus

Leader-based consensus algorithm. Uses a randomized election timeout to
elect a single leader per term. Log entries committed via majority
replication. See [[notes/paxos]] for the earlier algorithm this builds
on.

#distsys #algorithms
```

**`notes/paxos.md`**:
```
# Paxos

Classic consensus algorithm. Two phases: Prepare, Accept. Safe but
difficult to implement correctly. Multi-Paxos generalizes to a
replicated log.

#distsys #algorithms
```

## Task 1: research

Start Claude and ask:

> What do my notes say about consensus? Use the research-topic skill.

What happens:
1. Claude loads the `research-topic` skill (shipped in `workspace/.claude/skills/`).
2. It calls `vault_search(query="consensus")`: finds both notes.
3. It calls `vault_context(path="notes/raft.md")` and `vault_context(path="notes/paxos.md")`: one MCP call each returns content + frontmatter + tags + backlinks.
4. It synthesises a short summary and cites both note paths.

Observe the `⚙ Session: work` / idle prefix on your terminal tab as Claude transitions states.

## Task 2: add a scoped note

> Based on those two notes, create a summary at `agent-workspace/consensus-summary.md` linking to both.

Claude uses `vault_create(path="agent-workspace/consensus-summary.md", content=...)`. The path is inside `$OAS_VAULT_WRITE_DIR`, so it succeeds without any review modal: that's the `writeScoped` tier doing its job.

Check the file appeared. Obsidian also shows a debounced, rate-limited Notice summarising recent agent output (e.g. `Agent output: 1 created`). The notification rolls multiple writes inside the rate-limit window into one Notice rather than firing per-file. See the "Notify on agent output" setting to tune.

## Task 3: enable reviewed writes

So far Claude hasn't been able to touch the original `notes/raft.md` or `notes/paxos.md`: they're read-only at the filesystem level outside `$OAS_VAULT_WRITE_DIR`. To allow edits there with your approval:

**Settings → Agent Sandbox → MCP → Escalations → Vault-wide writes** → pick **Reviewed**. **Enable MCP server** must be on too. The plugin restarts the MCP server when you change this dropdown.

Then [restart Claude Code](getting-started.md#restart-claude-code), so that it loads the new tools. Now ask Claude:

> Add a "Related" section to notes/raft.md linking to notes/paxos.md.

Claude calls `vault_modify_reviewed(path="notes/raft.md", content=...)`. A modal pops up in Obsidian with the unified diff. **Approve** → the file is modified. **Reject** → nothing changes, Claude receives an error result.

The review modal is the human-in-the-loop gate. Every reviewed-tier write flows through it: `create`, `modify`, `append`, `prepend`, `patch`, `search_replace`, `frontmatter_set`, `frontmatter_delete`, `rename`, `move`, `delete`, plus `create_folder` and the batch path (`vault_batch_frontmatter`, which uses its own per-item modal).

## Task 4: analyse from context menu

The menu reads templates from `<vault>/.oas/prompts/` only. Copy the examples there first. Run this from the repo root, with the path of your vault:

```bash
vault="/path/to/your/vault"
mkdir -p "$vault/.oas/prompts"
cp workspace/.claude/prompts/*.md "$vault/.oas/prompts/"
```

Right-click `notes/raft.md` in the Obsidian file explorer, then press `Esc`. The first right-click after a copy can show the old list. Right-click again → **Analyse in Sandbox** → **Summarise**. If you only see **Custom prompt…**, wait 30 seconds and repeat.

A new terminal tab opens and Claude starts with the prompt from the template:

> Please summarise @notes/raft.md in 3–5 concise bullet points…

The folder `workspace/.claude/prompts/` holds examples to copy. To add your own, see [prompt templates](../how-to/customize-workspace.md#oasprompts-analyse-in-sandbox-templates).

## Troubleshooting

- **Claude doesn't see vault files**: check the status bar shows `▶ Running` and the container logs (`docker compose logs sandbox`) show ttyd listening. Try **Sandbox: Container Status**.
- **MCP tools don't work from Claude**: MCP must be on (MCP tab → **Enable MCP server**), and the Claude Code config inside the container needs the MCP server configured. Check `workspace/.mcp.json`. To let the container in, [set the MCP bind address](getting-started.md#set-the-mcp-bind-address) and [restart Claude Code](getting-started.md#restart-claude-code).
- **Review modal doesn't appear**: on the MCP tab, check that **Vault-wide writes** says **Reviewed**. If you changed it while Claude Code was open, [restart Claude Code](getting-started.md#restart-claude-code).

## What's next?

- `how-to/persistent-sessions.md`: keep Claude sessions alive across Obsidian restarts.
- `how-to/use-multiple-terminals.md`: run multiple independent agent conversations.
- `reference/commands.md`: the full set of plugin commands.
