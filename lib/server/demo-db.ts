import fs from "fs/promises";
import path from "path";
import { normalizeDatabase } from "../normalize";
import { createSeed } from "../seed";
import type { Database } from "../types";

const FILE = path.join(process.cwd(), "data", "db.json");

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function ensure(): Promise<Database> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    return normalizeDatabase(JSON.parse(raw) as Database);
  } catch {
    const seed = createSeed();
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(seed, null, 2));
    return seed;
  }
}

export function readDemoDb() {
  return enqueue(() => ensure());
}

export function updateDemoDb<T>(mutator: (db: Database) => T) {
  return enqueue(async () => {
    const db = await ensure();
    const result = mutator(db);
    await fs.writeFile(FILE, JSON.stringify(db, null, 2));
    return result;
  });
}

export function replaceDemoDb(next: Database) {
  return enqueue(async () => {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(next, null, 2));
    return next;
  });
}
