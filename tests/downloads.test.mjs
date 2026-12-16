import test from 'node:test';
import assert from 'node:assert/strict';
import { countApkDownloads } from '../src/lib/downloads.mjs';

const repo = 'https://github.com/example/android';
const apk = { id: 1, name: 'app.apk', state: 'uploaded', download_count: 12 };
const release = { draft: false, assets: [apk] };
const page = body => async () => Response.json(body);

test('includes public beta APKs, not drafts, incomplete uploads or other assets', async () => {
  const result = await countApkDownloads(repo, page([
    { ...release, draft: true, assets: [{ ...apk, id: 2 }] },
    { ...release, prerelease: true, assets: [
      apk, { ...apk, id: 3, name: 'old.APK', download_count: 7 },
      { ...apk, id: 4, name: 'app.apk.sha256' }, { ...apk, id: 5, state: 'starter' },
    ] },
  ]));
  assert.equal(result.total, 19);
});

test('paginates the Android repository and counts each asset ID once', async () => {
  let requests = 0;
  const result = await countApkDownloads(repo, async url => {
    requests++;
    assert.equal(url, `https://api.github.com/repos/example/android/releases?per_page=100&page=${requests}`);
    return Response.json(requests === 1 ? Array(100).fill(release) : [
      release, { ...release, assets: [{ ...apk, id: 8 }] },
    ]);
  });
  assert.equal(requests, 2);
  assert.equal(result.total, 24);
});

test('does not report a partial total if a later page fails', async () => {
  let first = true;
  await assert.rejects(countApkDownloads(repo, async () => {
    if (!first) return new Response(null, { status: 403 });
    first = false;
    return Response.json(Array(100).fill(release));
  }), /HTTP 403/);
});

test('distinguishes verified zero downloads from missing or invalid data', async () => {
  const withCount = download_count => page([{ ...release, assets: [{ ...apk, download_count }] }]);
  assert.equal((await countApkDownloads(repo, withCount(0))).total, 0);
  for (const count of [undefined, -1, '7', 0.5]) {
    await assert.rejects(countApkDownloads(repo, withCount(count)), /Invalid APK/);
  }
  await assert.rejects(countApkDownloads(repo, page([])), /No uploaded/);
  await assert.rejects(countApkDownloads(repo, page({})), /Invalid release/);
});
