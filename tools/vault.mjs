#!/usr/bin/env node
// AES-256-GCM + PBKDF2-SHA256 vault packer/unpacker (compatible with browser Web Crypto API)
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MAGIC = Buffer.from("MKV1", "ascii");
const ITERATIONS = 150000;
const SCRIPT_ORDER = ["familyData.js", "mapData.js", "audio.js", "sprites.js", "game.js"];

function normalizePass(pass) {
  return String(pass || "").trim().toLowerCase();
}

function walkFiles(dir, baseDir = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, baseDir));
    else results.push(path.relative(baseDir, full).replace(/\\/g, "/"));
  }
  return results.sort();
}

function mimeFor(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
}

function pack(srcDir, outFile, passcode) {
  const norm = normalizePass(passcode);
  if (!norm) throw new Error("Passcode must not be empty");

  const scripts = {};
  for (const name of SCRIPT_ORDER) {
    const full = path.join(srcDir, name);
    if (!fs.existsSync(full)) throw new Error(`Missing required script: ${full}`);
    scripts[name] = fs.readFileSync(full, "utf8");
  }

  const assets = {};
  const assetsRoot = path.join(srcDir, "assets");
  for (const rel of walkFiles(assetsRoot, srcDir)) {
    if (rel === "assets/og-cover.jpg") continue;
    const raw = fs.readFileSync(path.join(srcDir, rel));
    assets[rel] = { mime: mimeFor(rel), b64: raw.toString("base64") };
  }

  const extras = {};
  const csvPath = path.join(srcDir, "mikemon_attacks.csv");
  if (fs.existsSync(csvPath)) {
    extras["mikemon_attacks.csv"] = fs.readFileSync(csvPath, "utf8");
  }

  const plaintext = Buffer.from(JSON.stringify({ v: 1, scriptOrder: SCRIPT_ORDER, scripts, assets, extras }), "utf8");
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(Buffer.from(norm, "utf8"), salt, ITERATIONS, 32, "sha256");

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const iterBuf = Buffer.alloc(4);
  iterBuf.writeUInt32BE(ITERATIONS, 0);

  const blob = Buffer.concat([MAGIC, iterBuf, salt, iv, ciphertext, tag]);
  fs.writeFileSync(outFile, blob);
  console.log(`Packed vault -> ${outFile} (${(blob.length / 1024).toFixed(1)} KB, ${SCRIPT_ORDER.length} scripts, ${Object.keys(assets).length} assets)`);
}

function unpack(vaultFile, outDir, passcode) {
  const norm = normalizePass(passcode);
  const buf = fs.readFileSync(vaultFile);
  if (buf.length < 52 || !buf.subarray(0, 4).equals(MAGIC)) {
    throw new Error("Invalid vault header");
  }
  const iterations = buf.readUInt32BE(4);
  const salt = buf.subarray(8, 24);
  const iv = buf.subarray(24, 36);
  const ciphertext = buf.subarray(36, buf.length - 16);
  const tag = buf.subarray(buf.length - 16);

  const key = crypto.pbkdf2Sync(Buffer.from(norm, "utf8"), salt, iterations, 32, "sha256");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const payload = JSON.parse(plaintext.toString("utf8"));

  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, content] of Object.entries(payload.scripts || {})) {
    fs.writeFileSync(path.join(outDir, name), content, "utf8");
  }
  for (const [rel, meta] of Object.entries(payload.assets || {})) {
    const dest = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(meta.b64, "base64"));
  }
  for (const [name, content] of Object.entries(payload.extras || {})) {
    fs.writeFileSync(path.join(outDir, name), content, "utf8");
  }
  console.log(`Unpacked vault -> ${outDir} (${Object.keys(payload.scripts || {}).length} scripts, ${Object.keys(payload.assets || {}).length} assets)`);
}

const [cmd, a, b, c] = process.argv.slice(2);
if (cmd === "pack" && a && b && c) pack(a, b, c);
else if (cmd === "unpack" && a && b && c) unpack(a, b, c);
else {
  console.error("Usage:\n  node tools/vault.mjs pack <srcDir> <outFile> <passcode>\n  node tools/vault.mjs unpack <vaultFile> <outDir> <passcode>");
  process.exit(1);
}
