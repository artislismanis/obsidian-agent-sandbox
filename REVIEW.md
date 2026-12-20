# Review instructions

Two things must hold: the agent stays inside the container, and the notes in the vault survive. A gap in either is always Important.

- The container is the only wall. Check any change to a mount, a port, `sudo`, the firewall list or a token, and ask who can reach it from inside.
- The plugin must check what comes in through its tool server, such as a path or a tool name. Text from a note or an agent must not reach a shell unescaped.
- A tool that writes, moves or deletes must keep to its tier, and ask for review where that tier needs it.
- A change to a default must reach each place listed in `container/AGENTS.md`.
- A new download in the `Dockerfile` needs a pinned version and a checksum.
- The agent can edit `workspace/`, so nothing that guards the host may live there.
- A claim about behaviour needs a file and a line as proof.
- Skip lockfiles, built files and anything CI checks.
- Style and naming are a Nit. Report five of those at most.
