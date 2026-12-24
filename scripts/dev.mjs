// Start the mock API and Vite together for local development.
import { spawn } from "node:child_process";
import path from "node:path";

const mockPort = process.env.MOCK_API_PORT || "8787";
const env = { ...process.env, MOCK_API_PORT: mockPort };

const children = [];

function run(command, args, name) {
  const child = spawn(command, args, { stdio: "inherit", env, shell: process.platform === "win32" });
  child.on("exit", (code) => {
    if (code && code !== 0) console.error(`${name} exited with code ${code}`);
  });
  children.push(child);
  return child;
}

run(process.execPath, ["mock-api/server.mjs"], "mock-api");
run(path.join("node_modules", ".bin", process.platform === "win32" ? "vite.cmd" : "vite"), [], "vite");

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
