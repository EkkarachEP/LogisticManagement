import { appendFile, mkdir, readFile, readdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';

export type LogEntry = { calledAt: string } & Record<string, unknown>;

/** Append-only JSON Lines log, one file per month (`YYYY-MM.jsonl`, month taken from calledAt in UTC). */
export class JsonlLog<T extends LogEntry = LogEntry> {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dir: string) {}

  append(entry: T): Promise<void> {
    return this.serialize(async () => {
      await mkdir(this.dir, { recursive: true });
      await appendFile(this.fileFor(entry.calledAt.slice(0, 7)), JSON.stringify(entry) + '\n');
    });
  }

  async readMonth(month: string): Promise<T[]> {
    let text: string;
    try {
      text = await readFile(this.fileFor(month), 'utf8');
    } catch {
      return [];
    }
    return text
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as T);
  }

  async months(): Promise<string[]> {
    try {
      return (await readdir(this.dir))
        .filter((f) => /^\d{4}-\d{2}\.jsonl$/.test(f))
        .map((f) => f.slice(0, 7))
        .sort();
    } catch {
      return [];
    }
  }

  rewriteMonth(month: string, transform: (entry: T) => T): Promise<void> {
    return this.serialize(async () => {
      const entries = await this.readMonth(month);
      if (entries.length === 0) return;
      const file = this.fileFor(month);
      const tmp = `${file}.tmp-${process.pid}`;
      await writeFile(tmp, entries.map((e) => JSON.stringify(transform(e))).join('\n') + '\n');
      await rename(tmp, file);
    });
  }

  private fileFor(month: string): string {
    return path.join(this.dir, `${month}.jsonl`);
  }

  private serialize<R>(work: () => Promise<R>): Promise<R> {
    const run = this.queue.then(work, work);
    this.queue = run.catch(() => undefined);
    return run;
  }
}
