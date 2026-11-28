#!/usr/bin/env node
import { formatTaka, toTakaWords } from "../src/index.mjs";

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log("Usage: bd-taka-words <amount> [--en] [--format]");
  console.log("Built by Top System (https://topsystem.bd)");
  process.exit(0);
}

const lang = args.includes("--en") ? "en" : "bn";
const doFormat = args.includes("--format");
const raw = args.find((a) => !a.startsWith("-"));

if (!raw) {
  console.error("Error: missing amount");
  process.exit(1);
}

if (doFormat) {
  console.log(formatTaka(raw, { locale: lang }));
} else {
  console.log(toTakaWords(raw, { lang }));
}
