import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { checkPublicExport, runCli } from './public-export.mjs';

const syntheticBytes = Buffer.from('SYNTHETIC restricted fixture; no research content.');
const syntheticHash = createHash('sha256').update(syntheticBytes).digest('hex');
const bases = ['docs/atlas-india-audience-91', 'docs/atlas-india-audience-validation-91', 'docs/atlas-us-sport-audience-122',
  'docs/atlas-gb-sport-audience-114', 'docs/atlas-gb-sport-audience-validation-114'];
function removeFixture(cwd) {
  assert.equal(dirname(resolve(cwd)), resolve(tmpdir()));
  assert.match(basename(cwd), /^silbo-public-export-/);
  rmSync(cwd, { recursive: true, force: true });
}
function fixture() {
  const receipt = {
    schemaVersion: 1, recordKind: 'sanitized_private_research_receipt',
    publicGitPublicationEligible: true, archiveIntegrity: 'hash_verified_local_only',
    privateArchiveKey: 'synthetic/archive', privateReceiptHashes: [{ format: 'json', sha256: syntheticHash, archiveKey: 'synthetic/original' }],
    observations: [], canonicalIds: null, earnedPoints: 0,
    productionEligible: false, importEligible: false, publicationEligible: false,
  };
  const policy = { schemaVersion: 1, criticalReceipts: bases.map(base => ({ jsonPath: `${base}.json`, markdownPath: `${base}.md`, receipt: structuredClone(receipt), markdown: '# Synthetic receipt\n' })) };
  const files = new Map(policy.criticalReceipts.flatMap(entry => [[entry.jsonPath, JSON.stringify(entry.receipt)], [entry.markdownPath, entry.markdown]]));
  const check = (selectedPaths = [...files.keys()]) => checkPublicExport({ selectedPaths, policy, readBytes(path) { if (!files.has(path)) throw new Error('missing'); return Buffer.from(files.get(path)); } });
  return { policy, files, check };
}

test('valid narrow synthetic receipts and ordinary selected JSON pass', () => {
  const f = fixture(); f.files.set('docs/ordinary.json', '{"example":true}');
  assert.equal(f.check().ok, true);
});

test('malformed receipts, extra root/nested data, nonempty observations and activation fail', () => {
  for (const mutate of [
    r => { r.observations.push({ syntheticValue: 1 }); },
    r => { r.copiedText = 'synthetic'; },
    r => { r.privateReceiptHashes[0].extra = 'synthetic'; },
    r => { r.publicationEligible = true; },
    r => { r.privateReceiptHashes = []; },
    r => { r.privateReceiptHashes[0].sha256 = 'bad'; },
    r => { delete r.recordKind; },
    r => { r.privateArchiveKey = ''; },
  ]) {
    const f = fixture(); const r = JSON.parse(f.files.get(`${bases[0]}.json`)); mutate(r);
    f.files.set(`${bases[0]}.json`, JSON.stringify(r)); assert.equal(f.check([]).ok, false);
  }
  const f = fixture(); f.files.set(`${bases[0]}.json`, '{'); assert.equal(f.check().ok, false);
});

test('missing critical paths and extra Markdown text fail even if not selected', () => {
  for (const path of bases.flatMap(base => [`${base}.json`, `${base}.md`])) {
    const f = fixture(); f.files.delete(path); assert.equal(f.check([]).ok, false);
  }
  for (const base of bases) {
    const f = fixture(); f.files.set(`${base}.md`, '# Synthetic receipt\nExtra synthetic value\n'); assert.equal(f.check([]).ok, false);
  }
});

test('critical path omission/substitution in policy fails closed', () => {
  const f = fixture(); f.policy.criticalReceipts[0].jsonPath = 'docs/substitute.json';
  assert.equal(f.check([]).ok, false);
  const omitted = fixture(); omitted.policy.criticalReceipts.pop();
  assert.equal(omitted.check([]).ok, false);
});

test('explicit receipt keys reject extra values even if the policy template contains them', () => {
  const f = fixture(); const entry = f.policy.criticalReceipts[0];
  entry.receipt.copiedText = 'synthetic';
  f.files.set(entry.jsonPath, JSON.stringify(entry.receipt));
  assert.equal(f.check().ok, false);
});

test('root private publication marker blocks selected JSON only', () => {
  const f = fixture(); f.files.set('docs/private.json', '{"publicGitPublicationEligible":false}');
  assert.equal(f.check(['docs/private.json']).ok, false);
  assert.equal(f.check([]).ok, true);
});

test('root positive private marker blocks selected JSON even with positive public eligibility', () => {
  const f = fixture();
  for (const publicGitPublicationEligible of [undefined, true, false]) {
    f.files.set('docs/private.json', JSON.stringify({ privateResearchOnly: true, publicGitPublicationEligible }));
    const result = f.check(['docs/private.json']);
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes('docs/private.json: private_research_only'));
  }
  assert.equal(f.check([]).ok, true);
  for (const privateResearchOnly of [false, null, 'true', 1]) {
    f.files.set('docs/private.json', JSON.stringify({ privateResearchOnly }));
    assert.equal(f.check(['docs/private.json']).ok, true);
  }
});

test('sanitized critical receipts cannot acquire a positive private marker, including policy edits', () => {
  const f = fixture(); const entry = f.policy.criticalReceipts[0];
  entry.receipt.privateResearchOnly = true;
  f.files.set(entry.jsonPath, JSON.stringify(entry.receipt));
  assert.equal(f.check([]).ok, false);
});

test('existing root TypeScript JSONC configs are parsed and still enforce the marker', () => {
  const f = fixture(); f.files.set('tsconfig.app.json', '{ /* config comment */ "compilerOptions": {}, }');
  assert.equal(f.check(['tsconfig.app.json']).ok, true);
  f.files.set('tsconfig.app.json', '{ /* config comment */ "publicGitPublicationEligible": false, }');
  assert.equal(f.check(['tsconfig.app.json']).ok, false);
  f.files.set('tsconfig.app.json', '{ /* config comment */ "privateResearchOnly": true, }');
  assert.equal(f.check(['tsconfig.app.json']).ok, false);
});

test('nested text-byte archives cannot smuggle restricted original bytes', () => {
  const f = fixture();
  f.files.set('docs/archive.json', JSON.stringify({ snapshots: [{ rawBase64: syntheticBytes.toString('base64') }] }));
  assert.equal(f.check(['docs/archive.json']).ok, false);
  f.files.set('docs/archive.json', JSON.stringify({ snapshots: [{ rawBase64: Buffer.from('ordinary synthetic bytes').toString('base64') }] }));
  assert.equal(f.check(['docs/archive.json']).ok, true);
  for (const rawBase64 of [false, '%%%', 'YWJj\n']) {
    f.files.set('docs/archive.json', JSON.stringify({ rawBase64 }));
    assert.equal(f.check(['docs/archive.json']).ok, false);
  }
});

test('staged CLI checks actual index bytes, without staging or changing files', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'silbo-public-export-'));
  const git = args => execFileSync('git', args, { cwd, stdio: 'pipe' });
  const write = (path, value) => { mkdirSync(dirname(join(cwd, path)), { recursive: true }); writeFileSync(join(cwd, path), value); };
  try {
    const f = fixture(); git(['init', '--quiet']);
    for (const [path, value] of f.files) write(path, value);
    write('docs/data/atlas-public-export-policy.json', JSON.stringify(f.policy));
    write('docs/selected.json', '{"publicGitPublicationEligible":false}');
    git(['add', '--all']);
    write('docs/selected.json', '{"publicGitPublicationEligible":true}');
    const before = git(['status', '--porcelain=v1']).toString();
    assert.equal(runCli(['--staged'], cwd).ok, false);
    assert.equal(runCli([], cwd).ok, true);
    assert.equal(git(['status', '--porcelain=v1']).toString(), before);
    git(['add', 'docs/selected.json']);
    assert.equal(runCli(['--staged'], cwd).ok, true);
    write('docs/data/atlas-public-export-policy.json', '{}');
    assert.equal(runCli(['--staged'], cwd).ok, true);
    assert.equal(runCli([], cwd).ok, false);
    write('docs/data/atlas-public-export-policy.json', JSON.stringify(f.policy));
    write(`${bases[0]}.json`, '{"extra":"synthetic"}');
    assert.equal(runCli(['--staged'], cwd).ok, true);
    assert.equal(runCli([], cwd).ok, false);
    git(['rm', '--cached', `${bases[2]}.md`]);
    assert.equal(runCli(['--staged'], cwd).ok, false);
  } finally { removeFixture(cwd); }
});

test('staged CLI reads large research JSON and still rejects its private marker', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'silbo-public-export-'));
  const git = args => execFileSync('git', args, { cwd, stdio: 'pipe' });
  const write = (path, value) => { mkdirSync(dirname(join(cwd, path)), { recursive: true }); writeFileSync(join(cwd, path), value); };
  try {
    const f = fixture(); git(['init', '--quiet']);
    for (const [path, value] of f.files) write(path, value);
    write('docs/data/atlas-public-export-policy.json', JSON.stringify(f.policy));
    const payload = { publicGitPublicationEligible: true, syntheticPadding: 'x'.repeat(2 * 1024 * 1024) };
    write('docs/large.json', JSON.stringify(payload));
    git(['add', '--all']);
    const before = git(['status', '--porcelain=v1']).toString();
    assert.equal(runCli(['--staged'], cwd).ok, true);
    assert.equal(git(['status', '--porcelain=v1']).toString(), before);
    payload.publicGitPublicationEligible = false;
    write('docs/large.json', JSON.stringify(payload));
    git(['add', 'docs/large.json']);
    const result = runCli(['--staged'], cwd);
    assert.equal(result.ok, false);
    assert.deepEqual(result.errors, ['docs/large.json: public_git_publication_ineligible']);
  } finally { removeFixture(cwd); }
});

test('CLI root private marker follows the actual working or staged JSON view', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'silbo-public-export-'));
  const git = args => execFileSync('git', args, { cwd, stdio: 'pipe' });
  const write = (path, value) => { mkdirSync(dirname(join(cwd, path)), { recursive: true }); writeFileSync(join(cwd, path), value); };
  try {
    const f = fixture(); git(['init', '--quiet']);
    for (const [path, value] of f.files) write(path, value);
    write('docs/data/atlas-public-export-policy.json', JSON.stringify(f.policy));
    write('docs/selected.json', '{"privateResearchOnly":true,"publicGitPublicationEligible":true}');
    git(['add', '--all']);
    write('docs/selected.json', '{"publicGitPublicationEligible":true}');
    const before = git(['status', '--porcelain=v1']).toString();
    assert.deepEqual(runCli(['--staged'], cwd).errors, ['docs/selected.json: private_research_only']);
    assert.equal(runCli([], cwd).ok, true);
    assert.equal(git(['status', '--porcelain=v1']).toString(), before);
    git(['add', 'docs/selected.json']);
    write('docs/selected.json', '{"privateResearchOnly":true}');
    assert.equal(runCli(['--staged'], cwd).ok, true);
    assert.deepEqual(runCli([], cwd).errors, ['docs/selected.json: private_research_only']);
    write('docs/selected.json', '{"publicGitPublicationEligible":false}');
    git(['add', 'docs/selected.json']);
    assert.deepEqual(runCli(['--staged'], cwd).errors, ['docs/selected.json: public_git_publication_ineligible']);
    assert.deepEqual(runCli([], cwd).errors, ['docs/selected.json: public_git_publication_ineligible']);
  } finally { removeFixture(cwd); }
});
