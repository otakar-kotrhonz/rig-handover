import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readNight } from '../src/digest/read.js';

const tmp = mkdtempSync(join(tmpdir(), 'rig-digest-read-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function row(job: string) {
  const night = readNight('runs', '2026-10-28');
  const found = night?.rows.find((r) => r.job === job);
  if (found === undefined) throw new Error(`no row for ${job}`);
  return found;
}

describe('readNight on runs/2026-10-28.jsonl', () => {
  it('has 5 jobs, sorted, and 1 bad line', () => {
    const night = readNight('runs', '2026-10-28');
    expect(night).not.toBeNull();
    expect(night?.night).toBe('2026-10-28');
    expect(night?.rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ]);
    expect(night?.badLines).toBe(1);
    expect(night?.counts).toEqual({ ok: 10, retry: 4, fail: 1 });
  });

  it('counts retries and takes the last status', () => {
    expect(row('fixtures/refresh')).toMatchObject({ runs: 4, retries: 3, lastStatus: 'ok', lastError: null });
  });

  it('keeps the last error of a failed job', () => {
    expect(row('notes/backup')).toMatchObject({ lastStatus: 'fail', lastError: 'quota exceeded', owner: 'lane-07' });
  });

  it('keeps a null owner', () => {
    expect(row('digest/render').owner).toBeNull();
  });

  it('keeps times with their offset, as logged', () => {
    expect(row('lane/sync')).toMatchObject({
      runs: 8,
      retries: 1,
      firstAt: '2026-10-28T23:00:06+01:00',
      lastAt: '2026-10-29T05:00:04+01:00',
    });
  });
});

describe('readNight edge cases', () => {
  it('returns null for a night with no file', () => {
    expect(readNight('runs', '2026-01-01')).toBeNull();
  });

  it('returns null for a night that is not a date', () => {
    expect(readNight('runs', '../package')).toBeNull();
    expect(readNight('runs', '2026-10-28.jsonl')).toBeNull();
  });

  it('reads an empty file as nothing ran', () => {
    writeFileSync(join(tmp, '2026-11-01.jsonl'), '');
    expect(readNight(tmp, '2026-11-01')).toEqual({
      night: '2026-11-01',
      rows: [],
      counts: { ok: 0, retry: 0, fail: 0 },
      badLines: 0,
    });
  });

  it('counts invalid lines, skips blank ones, takes the last owner', () => {
    const lines = [
      '{"at":"2026-11-02T01:00:00+02:00","job":"a","status":"ok","owner":"x"}',
      '',
      '{"at":"2026-11-02T02:00:00+02:00","job":"a","status":"fail","owner":"y","error":"boom"}',
      '{"job":"a","status":"ok","owner":"x"}',
      '{"at":"2026-11-02T03:00:00+02:00","job":"a","status":"skipped","owner":"x"}',
      'not json',
      '[]',
      '   ',
    ];
    writeFileSync(join(tmp, '2026-11-02.jsonl'), `${lines.join('\n')}\n`);
    const night = readNight(tmp, '2026-11-02');
    expect(night?.badLines).toBe(4);
    expect(night?.counts).toEqual({ ok: 1, retry: 0, fail: 1 });
    expect(night?.rows).toEqual([
      {
        job: 'a',
        owner: 'y',
        runs: 2,
        retries: 0,
        lastStatus: 'fail',
        lastError: 'boom',
        firstAt: '2026-11-02T01:00:00+02:00',
        lastAt: '2026-11-02T02:00:00+02:00',
      },
    ]);
  });
});
