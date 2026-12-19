import net from "node:net";
import os from "node:os";
import path from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import process from "node:process";

const PORT = 6379;
const HOST = "127.0.0.1";

const isUp = () =>
  new Promise((resolve) => {
    const socket = net.connect(PORT, HOST);
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });

const run = (cmd, args) => spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" }).status === 0;

const startLocal = () => {
  const local = path.join(os.homedir(), ".local", "bin", "redis-server");
  const bin = existsSync(local) ? local : "redis-server";
  const dir = path.join(os.homedir(), ".local", "var", "redis");
  mkdirSync(dir, { recursive: true });
  return run(bin, ["--port", String(PORT), "--bind", HOST, "--daemonize", "yes", "--dir", dir, "--logfile", path.join(dir, "redis.log")]);
};

const startDocker = () =>
  run("docker", ["start", "redis-dev"]) ||
  run("docker", ["run", "-d", "-p", `${HOST}:${PORT}:${PORT}`, "--name", "redis-dev", "--restart", "unless-stopped", "redis:7-alpine"]);

if (await isUp()) {
  console.log(`Redis already running on ${HOST}:${PORT}`);
} else if ((process.platform !== "win32" && startLocal()) || startDocker()) {
  console.log(`Redis started on ${HOST}:${PORT}`);
} else {
  console.warn("Redis not started: install redis-server or Docker, or set REDIS_ENABLED=false in backend/.env");
}
