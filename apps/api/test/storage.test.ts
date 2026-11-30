import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp, readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { JsonCollection, DataFileError } from '../src/storage/jsonCollection';
import { JsonlLog } from '../src/storage/jsonlLog';

const itemSchema = z.object({ id: z.number().int().positive(), name: z.string() });
type Item = z.infer<typeof itemSchema>;

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'lgm-store-'));
});

describe('JsonCollection', () => {
  it('copies the seed file when the data file does not exist yet (TC-MD-01)', async () => {
    await mkdir(path.join(dir, 'seed'));
    await writeFile(path.join(dir, 'seed', 'items.json'), JSON.stringify([{ id: 1, name: 'คลัง 1' }]));

    const items = await JsonCollection.open<Item>(path.join(dir, 'items.json'), itemSchema, path.join(dir, 'seed', 'items.json'));

    expect(items.all()).toEqual([{ id: 1, name: 'คลัง 1' }]);
    const onDisk = JSON.parse(await readFile(path.join(dir, 'items.json'), 'utf8'));
    expect(onDisk).toEqual([{ id: 1, name: 'คลัง 1' }]);
  });

  it('starts empty when there is no data file and no seed', async () => {
    const items = await JsonCollection.open<Item>(path.join(dir, 'items.json'), itemSchema);
    expect(items.all()).toEqual([]);
  });

  it('assigns increasing ids and persists inserts and updates', async () => {
    const file = path.join(dir, 'items.json');
    const items = await JsonCollection.open<Item>(file, itemSchema);

    const a = await items.insert({ name: 'A' });
    const b = await items.insert({ name: 'B' });
    await items.update(a.id, { name: 'A2' });

    expect([a.id, b.id]).toEqual([1, 2]);
    const reopened = await JsonCollection.open<Item>(file, itemSchema);
    expect(reopened.all()).toEqual([{ id: 1, name: 'A2' }, { id: 2, name: 'B' }]);
    expect(reopened.get(2)).toEqual({ id: 2, name: 'B' });
  });

  it('keeps every record and unique ids under 20 concurrent inserts (TC-MD-06)', async () => {
    const file = path.join(dir, 'items.json');
    const items = await JsonCollection.open<Item>(file, itemSchema);

    await Promise.all(Array.from({ length: 20 }, (_, i) => items.insert({ name: `n${i}` })));

    const reopened = await JsonCollection.open<Item>(file, itemSchema);
    const ids = reopened.all().map((x) => x.id);
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    expect((await readdir(dir)).filter((f) => f.includes('.tmp'))).toEqual([]);
  });

  it('refuses to open a corrupted file, names it, and leaves it untouched (TC-MD-07)', async () => {
    const file = path.join(dir, 'items.json');
    await writeFile(file, '[{"id": 1, "name": ');

    await expect(JsonCollection.open<Item>(file, itemSchema)).rejects.toThrow(DataFileError);
    await expect(JsonCollection.open<Item>(file, itemSchema)).rejects.toThrow(/items\.json/);
    expect(await readFile(file, 'utf8')).toBe('[{"id": 1, "name": ');
  });

  it('refuses a file whose records fail the schema', async () => {
    const file = path.join(dir, 'items.json');
    await writeFile(file, JSON.stringify([{ id: 'x', name: 1 }]));

    await expect(JsonCollection.open<Item>(file, itemSchema)).rejects.toThrow(DataFileError);
  });

  it('reserves ids like a sequence: reserved ids are never handed out twice', async () => {
    const items = await JsonCollection.open<Item>(path.join(dir, 'items.json'), itemSchema);

    const reserved = items.reserveId();
    const other = await items.insert({ name: 'other' });
    const kept = await items.insert({ name: 'kept' }, { id: reserved });

    expect(reserved).toBe(1);
    expect(other.id).toBe(2);
    expect(kept.id).toBe(1);
    await expect(items.insert({ name: 'dup' }, { id: 1 })).rejects.toThrow(/duplicate/);
  });

  it('rejects updating a record that does not exist', async () => {
    const items = await JsonCollection.open<Item>(path.join(dir, 'items.json'), itemSchema);
    await expect(items.update(99, { name: 'x' })).rejects.toThrow();
  });
});

describe('JsonlLog', () => {
  it('appends one line per entry into a file per month and reads them back', async () => {
    const log = new JsonlLog(path.join(dir, 'calls'));

    await log.append({ id: 'a', calledAt: '2026-11-03T10:00:00.000Z' });
    await log.append({ id: 'b', calledAt: '2026-11-29T10:00:00.000Z' });
    await log.append({ id: 'c', calledAt: '2026-12-01T00:00:00.000Z' });

    expect(await readdir(path.join(dir, 'calls'))).toEqual(['2026-11.jsonl', '2026-12.jsonl']);
    expect((await log.readMonth('2026-11')).map((e) => e.id)).toEqual(['a', 'b']);
    expect(await log.readMonth('2025-01')).toEqual([]);
  });

  it('rewrites a month with a transform', async () => {
    const log = new JsonlLog(path.join(dir, 'calls'));
    await log.append({ id: 'a', calledAt: '2026-11-03T10:00:00.000Z', body: 'x' });

    await log.rewriteMonth('2026-11', (e) => ({ ...e, body: null }));

    expect(await log.readMonth('2026-11')).toEqual([{ id: 'a', calledAt: '2026-11-03T10:00:00.000Z', body: null }]);
  });
});
