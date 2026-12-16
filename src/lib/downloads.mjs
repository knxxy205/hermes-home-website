// Build-time only. Never fetch release data from a visitor's browser.
export async function countApkDownloads(repo, request = fetch) {
  const releases = new URL(`https://api.github.com/repos${new URL(repo).pathname}/releases`);
  const signal = AbortSignal.timeout(12_000);
  const seen = new Set();
  let total = 0;
  for (let page = 1; ; page++) {
    releases.search = `per_page=100&page=${page}`;
    const response = await request(releases.href, {
      headers: { Accept: 'application/vnd.github+json' },
      redirect: 'error', signal,
    });
    if (!response.ok) throw new Error(`GitHub releases: HTTP ${response.status}`);
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('Invalid release data');
    for (const release of batch) {
      if (release.draft) continue;
      for (const asset of release.assets) {
        if (asset.state !== 'uploaded' || !/\.apk$/i.test(asset.name)) continue;
        const { id, download_count: count } = asset;
        if (!Number.isSafeInteger(id) || !Number.isSafeInteger(count) || count < 0) {
          throw new Error('Invalid APK data');
        }
        if (seen.has(id)) continue;
        seen.add(id);
        total += count;
      }
    }
    if (batch.length < 100) break;
  }
  if (!seen.size) throw new Error('No uploaded APKs found');
  return { total, checkedAt: new Date() };
}

// Both static pages share one snapshot, including when the API is unavailable.
let snapshot;
export function getDownloads(repo) {
  return snapshot ??= countApkDownloads(repo).catch(error => {
    // A failed scheduled refresh must not replace the last good deployment.
    if (process.env.GITHUB_EVENT_NAME === 'schedule') throw error;
    console.warn('[downloads] GitHub data unavailable. Omitting the APK count.');
    return null;
  });
}
