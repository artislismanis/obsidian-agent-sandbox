# Tutorial: getting started

First-time setup through running Claude Code inside the sandbox. You'll install the plugin, point it at your Obsidian vault, start the container, and open a terminal running Claude Code.

## Prerequisites

- **Obsidian** ≥ 1.11.4 (the sudo-password setting relies on the secret-storage API added in 1.11.4).
- **Docker** installed and running. On Windows we assume WSL2 + Docker Desktop (or Rancher Desktop in Docker-compat mode). On macOS / Linux, Docker Desktop or native. If you're using **rootless Docker inside WSL**, see the troubleshooting note at the bottom of this page: the daemon needs user-linger enabled to survive logout.
- **This repository cloned somewhere** outside your vault (e.g. `~/code/obsidian-agent-sandbox`). The container build happens from there.
- A test vault. If you're nervous about this, create a fresh empty vault for your first run.

## 1. Build the container

```bash
cd ~/code/obsidian-agent-sandbox/container
docker compose build
```

This produces `oas-sandbox:latest` (~800 MB). Takes a few minutes the first time.

## 2. Install the plugin

Two options:

**Option A, BRAT (recommended).** See [`how-to/install-via-brat.md`](../how-to/install-via-brat.md). BRAT downloads the latest GitHub Release and keeps the plugin updated.

**Option B, build from source.**

```bash
cd ~/code/obsidian-agent-sandbox/plugin
npm install
npm run build
```

Copy the contents of `plugin/dist/` into `<your-vault>/.obsidian/plugins/agent-sandbox/`. Create the folder if it doesn't exist.

Either way: restart Obsidian → **Settings → Community plugins → Agent Sandbox → enable**.

## 3. Point it at your compose file

**Settings → Agent Sandbox → General**:

- **Docker mode**: `WSL` (Windows) or `Local` (macOS/Linux).
- **Docker Compose path**: the absolute path to `~/code/obsidian-agent-sandbox/container/`.
- **WSL distro name**: matters in WSL mode only. Default `Ubuntu`.

The settings tab validates the path on input: a green tick means Obsidian can see `docker-compose.yml`.

## 4. Start the container

Run the command **Sandbox: Start Container** from the command palette. (The ribbon's terminal icon, labelled **Open Sandbox Terminal**, opens a terminal once the container is up. If the container is stopped, it prompts you to start it.)

The status bar cycles through:
- `Sandbox: ⏳ Starting`
- `Sandbox: ▶ Running` once ttyd responds.

If a port is already in use, a Notice explains which one. Free it (close whatever else is listening on 7681 or 28080) and retry.

## 5. Open a terminal

Ribbon → **Open Sandbox Terminal**, or command **Sandbox: Open Terminal**, or `obsidian://agent-sandbox/open-terminal`.

A new Obsidian tab opens hosting xterm.js connected to the container's ttyd. You should see a bash prompt.

## 6. Run Claude Code

At the prompt:

```bash
claude
```

Claude Code's TUI comes up. On first run it'll prompt for authentication (browser flow). Your auth persists in the `oas-claude-config` volume across container rebuilds.

Try something safe:

> List the first 5 files in my vault.

Claude should use its filesystem tools (via the sandboxed container) to respond.

## 7. Try the MCP integration

The plugin runs an MCP server on your host, on port `28080`. Claude Code calls it from the container.

### Set the MCP bind address

The default, `127.0.0.1`, keeps the server hidden from the container on most setups. Open a second sandbox terminal, as in step 5. Look up the address of your host there:

```bash
getent hosts host.docker.internal
```

Find your setup in the table. Put its bind address in **Settings → Agent Sandbox → MCP → MCP bind address**. The MCP server restarts on its own.

| Setup | MCP bind address | What the address is |
|---|---|---|
| Windows, WSL in NAT mode (the default) | The address `getent` printed | The Windows `vEthernet (WSL)` adapter |
| Windows, WSL in mirrored mode | The address `getent` printed | A Windows network adapter, often your LAN address |
| Linux, Docker Engine | The address `getent` printed, often `172.17.0.1` | The Docker bridge gateway |
| macOS or Linux, Docker Desktop | `127.0.0.1` | The host itself. Docker Desktop passes the calls on |
| Any, as a last resort | `0.0.0.0` | Every network adapter on the host |

On Windows, use the WSL rows for Docker Desktop and Rancher Desktop too. To see your WSL mode, run `wslinfo --networking-mode` in your WSL distro.

- **`0.0.0.0` opens MCP to your LAN.** The auth token is then the only guard.
- In mirrored mode, a LAN address lets other machines on your LAN reach MCP too.
- The WSL address can change when Windows restarts. If MCP stops working, run **Sandbox: Restart Container**. Then open a new terminal, look up the address, update the setting and run `claude`.
- If the address is right but calls time out, check the firewall on your host. It must let the container in on the MCP port, `28080` by default.

### Restart Claude Code

Claude Code loads the MCP tools when it starts. If you changed the bind address, the session from step 6 does not have them. In the first terminal, type `/exit`. Then start Claude Code again:

```bash
claude
```

### Search the vault

Ask Claude:

> Search my vault for notes about "project planning".

You should see it use `vault_search` (via the MCP server) and return structured results with metadata, not raw greps.

## Troubleshooting

### Rootless Docker in WSL: socket missing after reboot

If `docker info` fails with `dial unix /run/user/1000/docker.sock: connect: no such file or directory`, the rootless `dockerd` user service isn't running. WSL doesn't start user services on login by default, and without linger enabled they die when the shell exits.

One-time fix (as the Linux user, not root):

```bash
sudo loginctl enable-linger $USER       # keep user services alive after logout
systemctl --user enable --now docker    # auto-start rootless dockerd
```

Verify: `systemctl --user status docker` shows `active (running)` and `/run/user/$(id -u)/docker.sock` exists.

### Rootless Docker in WSL: `unable to apply cgroup configuration … Interactive authentication required`

If containers fail to start with that error, the rootless daemon is defaulting to the `systemd` cgroup driver but there's no per-user D-Bus session to talk to. Switch it to `cgroupfs`:

```bash
mkdir -p ~/.config/docker
cat > ~/.config/docker/daemon.json <<'EOF'
{
  "exec-opts": ["native.cgroupdriver=cgroupfs"]
}
EOF
systemctl --user restart docker
```

Apply before first `dockerd-rootless.sh` start, or restart the daemon afterwards.

## What's next?

- **Settings → Agent Sandbox → MCP**: opt into escalations as you get comfortable. `writeReviewed` for human-in-the-loop writes outside the workspace directory, `extensions` for Dataview/Templater/Tasks integration.
- Read `tutorials/first-agent-task.md` for a walk-through on a real task.
- Read `explanation/security-model.md` to understand what the sandbox does and doesn't protect against.
