// Puts the open voice model (Supertonic 3, OpenRAIL-M licence) in .voice/ before the build, so the Gussa Test can speak.
// It is about 145 MB, so it isn't kept in git. Between Vercel builds it is kept in the build cache.
// If anything here fails, the build carries on: the Gussa Test then uses the visitor's own phone voice.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2";
const SHA256 = "82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427";
const KEEP = ["duration_predictor.int8.onnx", "text_encoder.int8.onnx", "vector_estimator.int8.onnx", "vocoder.int8.onnx", "tts.json", "unicode_indexer.bin", "voice.bin", "LICENSE"];

const root = process.cwd();
const dest = path.join(root, ".voice");
const cache = path.join(root, ".next", "cache", "gussa-voice-3-int8");
const full = (dir) => KEEP.every((f) => existsSync(path.join(dir, f)));

try {
  if (full(dest)) {
    console.log("Voice model already in place.");
  } else {
    if (!full(cache)) {
      console.log("Downloading the voice model…");
      const res = await fetch(URL);
      if (!res.ok) throw new Error(`download answered ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const got = createHash("sha256").update(buf).digest("hex");
      if (got !== SHA256) throw new Error("the download doesn't match the expected file");
      const tmp = path.join(root, ".next", "cache", "gussa-voice-tmp");
      rmSync(tmp, { recursive: true, force: true });
      mkdirSync(tmp, { recursive: true });
      writeFileSync(path.join(tmp, "m.tar.bz2"), buf);
      execFileSync("tar", ["-xjf", "m.tar.bz2"], { cwd: tmp });
      const inner = readdirSync(tmp, { withFileTypes: true }).find((d) => d.isDirectory());
      mkdirSync(cache, { recursive: true });
      for (const f of KEEP) cpSync(path.join(tmp, inner.name, f), path.join(cache, f));
      rmSync(tmp, { recursive: true, force: true });
    }
    mkdirSync(dest, { recursive: true });
    for (const f of KEEP) cpSync(path.join(cache, f), path.join(dest, f));
    console.log(`Voice model ready (${Math.round(KEEP.reduce((n, f) => n + readFileSync(path.join(dest, f)).length, 0) / 1e6)} MB).`);
  }
} catch (e) {
  console.warn(`Voice model not available, building without it: ${e.message}`);
}
