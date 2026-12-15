import { cpSync } from "node:fs";
cpSync("client/public", "dist", { recursive: true });
