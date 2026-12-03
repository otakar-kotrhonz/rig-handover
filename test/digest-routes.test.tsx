// Plan morning-digest § 2d. Route tests for § 2a (GET /digest/:night) and § 2b (GET /api/digest/:night).
// Written against the spec; the routes live in another worker's branch.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const NIGHT = '2026-01-01';
const EMPTY = '2026-01-02';
const BAD = '2026-01-03';
const MISSING = '2026-01-09';

// File order is deliberately not job order: the routes must sort by job.
const normalLines = [
  { at: '2026-01-01T01:00:00+01:00', job: 'zeta-build', status: 'ok', owner: 'ana' },
  { at: '2026-01-01T01:05:00+01:00', job: 'alpha-deploy', status: 'retry', owner: null, error: 'timeout' },
  { at: '2026-01-01T01:10:00+01:00', job: 'alpha-deploy', status: 'fail', owner: null, error: 'exit 1' },
  { at: '2026-01-01T01:20:00+01:00', job: 'zeta-build', status: 'ok', owner: 'ana' },
];

const badLine = '{"at":"2026-01-03T01:00:00+01:00","job":"x/y","sta';
const goodLine = JSON.stringify({ at: '2026-01-03T02:00:00+01:00', job: 'mid-sync', status: 'ok', owner: 'bo' });

let runsDir: string;

const config = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir: '' };

beforeAll(() => {
  runsDir = mkdtempSync(join(tmpdir(), 'rig-digest-'));
  writeFileSync(join(runsDir, `${NIGHT}.jsonl`), normalLines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  writeFileSync(join(runsDir, `${EMPTY}.jsonl`), '');
  writeFileSync(join(runsDir, `${BAD}.jsonl`), `${goodLine}\n${badLine}\n`);
});

afterAll(() => {
  rmSync(runsDir, { recursive: true, force: true });
});

function app() {
  return createApp({ ...config, runsDir });
}

/** Job names as they appear in the HTML, in the order they appear there. */
function jobOrderInHtml(html: string, jobs: string[]): string[] {
  return jobs
    .map((job) => ({ job, at: html.indexOf(job) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((x) => x.job);
}

describe('GET /digest/:night (page)', () => {
  it('renders one table of jobs sorted by job', async () => {
    const res = await app().request(`/digest/${NIGHT}`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain('alpha-deploy');
    expect(html).toContain('zeta-build');
    expect(html).toContain('<table');
    expect(jobOrderInHtml(html, ['alpha-deploy', 'zeta-build'])).toEqual(['alpha-deploy', 'zeta-build']);
  });

  it('returns 404 for a night with no file', async () => {
    const res = await app().request(`/digest/${MISSING}`);
    expect(res.status).toBe(404);
  });

  it('renders "nothing ran" for an empty night', async () => {
    const res = await app().request(`/digest/${EMPTY}`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain('nothing ran');
  });

  it('still renders a night with a bad line', async () => {
    const res = await app().request(`/digest/${BAD}`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain('mid-sync');
  });
});

describe('GET /api/digest/:night (JSON)', () => {
  it('returns { night, rows, counts, badLines } with rows sorted by job', async () => {
    const res = await app().request(`/api/digest/${NIGHT}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.night).toBe(NIGHT);
    expect(body.counts).toEqual({ ok: 2, retry: 1, fail: 1 });
    expect(body.badLines).toBe(0);
    const jobs = body.rows.map((r: { job: string }) => r.job);
    expect(jobs).toEqual(['alpha-deploy', 'zeta-build']);
  });

  it('keeps the JSON and the page in the same job order', async () => {
    const jsonRes = await app().request(`/api/digest/${NIGHT}`);
    const json = await jsonRes.json();
    const htmlRes = await app().request(`/digest/${NIGHT}`);
    const html = await htmlRes.text();
    const jsonJobs = json.rows.map((r: { job: string }) => r.job);
    expect(jobOrderInHtml(html, jsonJobs)).toEqual(jsonJobs);
  });

  it('returns 404 for a night with no file', async () => {
    const res = await app().request(`/api/digest/${MISSING}`);
    expect(res.status).toBe(404);
  });

  it('returns rows [] for an empty night', async () => {
    const res = await app().request(`/api/digest/${EMPTY}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.rows).toEqual([]);
    expect(body.badLines).toBe(0);
  });

  it('counts a bad line and keeps the good rows', async () => {
    const res = await app().request(`/api/digest/${BAD}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.badLines).toBe(1);
    expect(body.rows.map((r: { job: string }) => r.job)).toEqual(['mid-sync']);
  });
});
