/**
 * MCP smoke test: reads .mcp.json (single source of truth), performs a real
 * initialize + tools/list handshake against every configured server, prints
 * the tool counts/names and exits non-zero if any server fails.
 *
 *   npm run mcp:smoke
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const configPath = path.join(process.cwd(), ".mcp.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const servers = Object.entries(config.mcpServers ?? {});

function probeArgs(name, args) {
  // Force headless for browser MCP servers so the smoke test never opens a window.
  if (name === "playwright" && !args.includes("--headless")) return [...args, "--headless"];
  if (name === "chrome-devtools" && !args.some((arg) => arg.startsWith("--headless"))) {
    return [...args, "--headless=true"];
  }
  return args;
}

async function probe(name, command, args) {
  return new Promise((resolve) => {
    const child = spawn(command === "node" ? process.execPath : command, args, {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let buf = "";
    let tools = null;
    let stderr = "";
    const finish = (result) => {
      clearTimeout(timer);
      try {
        child.kill();
      } catch {
        /* already exited */
      }
      resolve({ name, ...result });
    };
    const timer = setTimeout(() => finish({ ok: false, error: "timeout" }), 30000);
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line.startsWith("{")) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        if (msg.id === 1) {
          child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
          child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
        }
        if (msg.id === 2) {
          tools = (msg.result?.tools ?? []).map((tool) => tool.name);
          finish({ ok: Array.isArray(tools) && tools.length > 0, count: tools.length, tools });
        }
      }
    });
    child.on("error", (error) => finish({ ok: false, error: String(error) }));
    child.on("exit", (code) => {
      if (tools === null) finish({ ok: false, error: `exited (${code}) ${stderr.trim().slice(0, 200)}` });
    });
    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "probe", version: "1.0" },
        },
      }) + "\n",
    );
  });
}

let failed = 0;
for (const [name, server] of servers) {
  const args = probeArgs(name, server.args ?? []);
  const result = await probe(name, server.command ?? "node", args);
  if (!result.ok) failed += 1;
  console.log(`${name}: ok=${result.ok} tools=${result.count ?? 0}${result.error ? " error=" + result.error : ""}`);
  if (result.tools) console.log("  " + result.tools.join(", "));
}
if (servers.length === 0) {
  console.log("No MCP servers configured in .mcp.json");
  failed = 1;
}
process.exit(failed > 0 ? 1 : 0);
