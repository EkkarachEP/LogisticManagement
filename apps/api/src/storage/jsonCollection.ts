import { readFile, writeFile, rename, mkdir, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

export class DataFileError extends Error {
  constructor(readonly file: string, reason: string) {
    super(`data file ${file} is invalid: ${reason}`);
    this.name = 'DataFileError';
  }
}

export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} not found`);
    this.name = 'NotFoundError';
  }
}

type WithId = { id: number };

/**
 * A JSON array file used as a table. The whole collection is held in memory and every
 * write replaces the file atomically (temp file + rename). Writes are serialized, so the
 * API must run as a single process (implementation-plan-v1, A5).
 */
export class JsonCollection<T extends WithId> {
  private queue: Promise<unknown> = Promise.resolve();
  private tmpCounter = 0;
  private lastId: number;

  private constructor(
    private readonly file: string,
    private records: T[],
  ) {
    this.lastId = records.reduce((max, r) => Math.max(max, r.id), 0);
  }

  /**
   * Hand out the next id without writing anything, like a database sequence. Pass it to
   * insert() later; if the work fails the id is simply skipped.
   */
  reserveId(): number {
    return ++this.lastId;
  }

  static async open<T extends WithId>(file: string, schema: z.ZodType<T>, seedFile?: string): Promise<JsonCollection<T>> {
    await mkdir(path.dirname(file), { recursive: true });
    if (!(await exists(file))) {
      if (seedFile && (await exists(seedFile))) await copyFile(seedFile, file);
      else await writeFile(file, '[]\n');
    }

    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(file, 'utf8'));
    } catch (err) {
      throw new DataFileError(file, (err as Error).message);
    }
    const parsed = z.array(schema).safeParse(raw);
    if (!parsed.success) throw new DataFileError(file, parsed.error.message);

    return new JsonCollection<T>(file, parsed.data);
  }

  all(): T[] {
    return this.records.map((r) => structuredClone(r));
  }

  get(id: number): T | undefined {
    const found = this.records.find((r) => r.id === id);
    return found ? structuredClone(found) : undefined;
  }

  insert(data: Omit<T, 'id'>, opts: { id?: number } = {}): Promise<T> {
    return this.serialize(async () => {
      const id = opts.id ?? this.reserveId();
      if (this.records.some((r) => r.id === id)) throw new Error(`duplicate id ${id}`);
      const record = { ...structuredClone(data), id } as T;
      await this.persist([...this.records, record]);
      return structuredClone(record);
    });
  }

  update(id: number, patch: Partial<Omit<T, 'id'>>): Promise<T> {
    return this.serialize(async () => {
      const index = this.records.findIndex((r) => r.id === id);
      if (index < 0) throw new NotFoundError(`record ${id}`);
      const updated = { ...this.records[index]!, ...structuredClone(patch), id } as T;
      const next = [...this.records];
      next[index] = updated;
      await this.persist(next);
      return structuredClone(updated);
    });
  }

  private async persist(next: T[]): Promise<void> {
    const tmp = `${this.file}.tmp-${process.pid}-${++this.tmpCounter}`;
    await writeFile(tmp, JSON.stringify(next, null, 2) + '\n');
    await rename(tmp, this.file);
    this.records = next; // only after the file is safely replaced
  }

  private serialize<R>(work: () => Promise<R>): Promise<R> {
    const run = this.queue.then(work, work);
    this.queue = run.catch(() => undefined);
    return run;
  }
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}
