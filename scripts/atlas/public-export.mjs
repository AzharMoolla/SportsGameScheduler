import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import ts from 'typescript';

const POLICY_PATH = 'docs/data/atlas-public-export-policy.json';
const CRITICAL_BASES = ['docs/atlas-india-audience-91', 'docs/atlas-india-audience-validation-91', 'docs/atlas-us-sport-audience-122',
  'docs/atlas-gb-sport-audience-114', 'docs/atlas-gb-sport-audience-validation-114'];
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const normalizeMarkdown = text => text.replace(/\r\n/g, '\n');
const RECEIPT_KEYS = new Set(['schemaVersion', 'batch', 'recordKind', 'originalRole', 'status',
  'publicGitPublicationEligible', 'publicReceiptScope', 'privateArchiveKey', 'privateReceiptHashes',
  'archiveIntegrity', 'observationCountHeldPrivately', 'observations', 'canonicalIds', 'earnedPoints',
  'productionEligible', 'importEligible', 'publicationEligible', 'privateQaRequired', 'reason', 'comparativeRankPublished']);
const archiveKey = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value)
  && !value.split('/').some(part => part === '..' || part === '.');

// Exact recursive key/value matching is intentional: metadata fields cannot carry extra prose.
export function validateReceipt(receipt, expected) {
  if (!plain(receipt) || Object.keys(receipt).some(key => !RECEIPT_KEYS.has(key)) || !isDeepStrictEqual(receipt, expected)) return false;
  return receipt.recordKind === 'sanitized_private_research_receipt'
    && receipt.privateResearchOnly !== true
    && receipt.publicGitPublicationEligible === true
    && receipt.archiveIntegrity === 'hash_verified_local_only'
    && archiveKey(receipt.privateArchiveKey)
    && Array.isArray(receipt.observations) && receipt.observations.length === 0
    && receipt.canonicalIds === null && receipt.earnedPoints === 0
    && ['productionEligible', 'importEligible', 'publicationEligible'].every(key => receipt[key] === false)
    && Array.isArray(receipt.privateReceiptHashes) && receipt.privateReceiptHashes.length > 0
    && receipt.privateReceiptHashes.every(hash => plain(hash)
      && isDeepStrictEqual(Object.keys(hash).sort(), ['archiveKey', 'format', 'sha256'])
      && ['json', 'md'].includes(hash.format) && /^[a-f0-9]{64}$/.test(hash.sha256)
      && archiveKey(hash.archiveKey));
}

function archiveContainsRestrictedBytes(value, hashes) {
  if (Array.isArray(value)) return value.some(item => archiveContainsRestrictedBytes(item, hashes));
  if (!plain(value)) return false;
  if (Object.hasOwn(value, 'rawBase64')) {
    const encoded = value.rawBase64;
    // Fail closed for malformed archive fields rather than silently skipping them.
    if (typeof encoded !== 'string' || encoded.length % 4 !== 0
      || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) return true;
    const decoded = Buffer.from(encoded, 'base64');
    if (hashes.has(sha256(decoded))) return true;
  }
  return Object.values(value).some(item => archiveContainsRestrictedBytes(item, hashes));
}

/** readBytes supplies one consistent view: working tree or Git index, never a fallback. */
export function checkPublicExport({ selectedPaths, readBytes, policy }) {
  const errors = [];
  const hashes = new Set();
  if (policy?.schemaVersion !== 1 || !Array.isArray(policy.criticalReceipts)
    || policy.criticalReceipts.length !== 5
    || !isDeepStrictEqual(policy.criticalReceipts.map(entry => entry.jsonPath).sort(), CRITICAL_BASES.map(base => `${base}.json`).sort())
    || policy.criticalReceipts.some(entry => entry.markdownPath !== entry.jsonPath.replace(/\.json$/, '.md') || typeof entry.markdown !== 'string')) {
    return { ok: false, errors: ['invalid_export_policy'] };
  }
  for (const entry of policy.criticalReceipts) {
    try {
      const receipt = JSON.parse(readBytes(entry.jsonPath).toString('utf8'));
      if (!validateReceipt(receipt, entry.receipt)) errors.push(`${entry.jsonPath}: invalid_sanitized_receipt`);
      const markdown = readBytes(entry.markdownPath).toString('utf8');
      if (normalizeMarkdown(markdown) !== normalizeMarkdown(entry.markdown)) errors.push(`${entry.markdownPath}: invalid_sanitized_markdown`);
    } catch { errors.push(`${entry.jsonPath}: missing_or_malformed_critical_pair`); }
    // Only safe, pinned hash metadata is used; restricted archives are never opened.
    for (const hash of entry.receipt?.privateReceiptHashes ?? []) hashes.add(hash.sha256);
  }
  for (const path of [...new Set(selectedPaths)]) {
    if (!/\.json$/i.test(path)) continue;
    let value;
    try {
      const text = readBytes(path).toString('utf8');
      if (/^tsconfig(?:\.[^/]+)?\.json$/.test(path)) {
        // Existing root TypeScript configs are JSONC; use the installed compiler parser.
        const parsed = ts.parseConfigFileTextToJson(path, text);
        if (parsed.error || parsed.config === undefined) throw new Error('invalid_jsonc');
        value = parsed.config;
      } else value = JSON.parse(text);
    }
    catch { errors.push(`${path}: missing_or_malformed_selected_json`); continue; }
    if (value?.publicGitPublicationEligible === false) errors.push(`${path}: public_git_publication_ineligible`);
    if (value?.privateResearchOnly === true) errors.push(`${path}: private_research_only`);
    if (archiveContainsRestrictedBytes(value, hashes)) errors.push(`${path}: unsafe_text_byte_archive`);
  }
  return { ok: errors.length === 0, errors };
}

export function runCli(args = process.argv.slice(2), cwd = process.cwd()) {
  if (args.some(arg => arg !== '--staged') || args.length > 1) throw new Error('usage: node scripts/atlas/public-export.mjs [--staged]');
  const staged = args.includes('--staged');
  // Research indexes exceed Node's default 1 MiB stdout buffer. Keep the read
  // bounded while supporting their real index bytes without a working fallback.
  const git = (args, directory = cwd) => execFileSync('git', args, { cwd: directory, encoding: null, maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const root = git(['rev-parse', '--show-toplevel']).toString('utf8').trim();
  const paths = staged
    ? git(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z', '--'], root).toString('utf8').split('\0').filter(Boolean)
    : git(['ls-files', '--cached', '--others', '--exclude-standard', '-z'], root).toString('utf8').split('\0').filter(Boolean);
  const readBytes = path => staged ? git(['show', `:${path}`], root) : readFileSync(resolve(root, path));
  const policy = JSON.parse(readBytes(POLICY_PATH).toString('utf8'));
  return checkPublicExport({ selectedPaths: paths, readBytes, policy });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = runCli();
    // Never print parsed values or file bytes, including on failure.
    console.log(JSON.stringify({ check: 'atlas_public_export', ...result }));
    process.exitCode = result.ok ? 0 : 1;
  } catch { console.error('atlas_public_export: unable_to_read_selected_git_view'); process.exitCode = 1; }
}
