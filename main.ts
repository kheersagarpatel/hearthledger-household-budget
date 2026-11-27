import fs from "node:fs";
import path from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const root = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const appSrc = path.join(root, "app");
const shotsSrc = path.join(root, "screenshots");

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(appSrc, path.join(outDir, "app"), { recursive: true });
fs.cpSync(shotsSrc, path.join(outDir, "screenshots"), { recursive: true });

const dossierBytes = buildDossier(root, { text_max_bytes: 163840 });
fs.writeFileSync(path.join(outDir, "dossier.json"), dossierBytes);
