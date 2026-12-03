// @ts-check
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.output', '.astro',
  '.svelte-kit', '.vercel', '.netlify', '.turbo', '.cache', 'coverage', 'vendor', '.vitepress',
]);
const MAX_FILE_BYTES = 512 * 1024;
const MAX_FILES = 100_000;

const SITE_DEPS = [
  'next', 'astro', 'nuxt', 'gatsby', '@sveltejs/kit', '@remix-run/react', 'react-router',
  '@11ty/eleventy', 'vitepress', '@docusaurus/core', '@solidjs/start', '@builder.io/qwik-city',
  'metalsmith', 'hexo', 'vuepress', '@vuepress/core', 'gridsome',
];
// Static site generators that need no package.json: Hugo and Jekyll.
const SITE_FILES = /^(?:hugo\.(?:toml|ya?ml|json)|_config\.ya?ml)$/;
// Software people install and run themselves, which the CRA covers even when it isn't on npm.
const APP_DEPS = ['electron', '@tauri-apps/api', 'react-native', 'expo', '@capacitor/core'];

/**
 * @typedef {{ path: string, text: string }} SourceFile
 * @typedef {{
 *   root: string,
 *   pkg: Record<string, any> | null,
 *   deps: Set<string>,
 *   files: string[],
 *   read: (path: string) => string | null,
 *   isSite: boolean,
 *   isProduct: boolean,
 *   truncated: boolean,
 *   warnings: string[],
 * }} Project
 */

/**
 * Lists every file under root (relative, forward slashes), skipping build output and dependencies.
 * Symlinks are not followed, so a link loop cannot hang the scan.
 * @param {string} root
 * @param {string[]} warnings
 */
function walk(root, warnings) {
  /** @type {string[]} */
  const files = [];
  /** @param {string} dir */
  const visit = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      warnings.push(`Could not read ${relative(root, dir) || '.'} (${/** @type {NodeJS.ErrnoException} */ (err).code}), so it was not scanned.`);
      return;
    }
    for (const entry of entries) {
      if (files.length >= MAX_FILES) return;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        // .github and .well-known hold files the checks look for; other dot-dirs are tool caches.
        if (SKIP_DIRS.has(entry.name)) continue;
        if (entry.name.startsWith('.') && entry.name !== '.github' && entry.name !== '.well-known') continue;
        visit(full);
      } else if (entry.isFile()) {
        files.push(relative(root, full).split(sep).join('/'));
      }
    }
  };
  visit(root);
  return files;
}

/**
 * @param {string} root
 * @param {{ cra?: string }} [options]
 * @returns {Project}
 */
export function loadProject(root, options = {}) {
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`${root} is not a directory.`);
  /** @type {string[]} */
  const warnings = [];
  const files = walk(root, warnings);
  if (files.length >= MAX_FILES) warnings.push(`This repository has more than ${MAX_FILES.toLocaleString('en')} files. Only the first ${MAX_FILES.toLocaleString('en')} were scanned, so findings may be missing.`);
  /** @type {Map<string, string | null>} */
  const cache = new Map();
  /** @param {string} path */
  const read = (path) => {
    if (!cache.has(path)) {
      let text = null;
      try {
        const buf = readFileSync(join(root, path));
        // Large or binary files are not source we can reason about.
        // Strip a byte-order mark: Windows editors add one, and JSON.parse rejects it.
        if (buf.length <= MAX_FILE_BYTES && !buf.subarray(0, 8000).includes(0)) text = buf.toString('utf8').replace(/^\uFEFF/, '');
      } catch {}
      cache.set(path, text);
    }
    return cache.get(path) ?? null;
  };

  /** @param {string} path */
  const json = (path) => {
    try {
      return JSON.parse(read(path) ?? '');
    } catch {
      return null;
    }
  };
  /** @type {Record<string, any> | null} */
  const pkg = existsSync(join(root, 'package.json')) ? json('package.json') : null;
  if (existsSync(join(root, 'package.json')) && !pkg) warnings.push('package.json is not valid JSON, so euready could not tell what kind of project this is.');

  // In a monorepo the root package.json is usually private and lists no framework. The workspace
  // packages decide what the repository is. Examples, fixtures and templates do not.
  const workspaces = !!pkg?.workspaces || files.includes('pnpm-workspace.yaml');
  const manifests = [
    pkg,
    ...(workspaces
      ? files
          .filter((f) => f !== 'package.json' && f.endsWith('/package.json') && !/(?:^|\/)(?:examples?|fixtures?|templates?|tests?|__tests__|e2e|playground)\//.test(f))
          .map(json)
      : []),
  ].filter(Boolean);

  const deps = new Set(manifests.flatMap((m) => Object.keys({ ...m.dependencies, ...m.devDependencies, ...m.peerDependencies })));
  /** @param {Record<string, any>} m */
  const publishable = (m) => m.private !== true && !!m.name && !!(m.bin || m.main || m.exports || m.module);

  // A published library keeps frameworks in devDependencies to test against; that does not make it a site.
  // An index.html alone is the UI of an Electron or Tauri app as often as it is a website.
  const isApp = APP_DEPS.some((d) => deps.has(d)) || files.some((f) => /^src-tauri\/tauri\.conf\.json5?$/.test(f));
  const isSite =
    // react-router inside a desktop or mobile app is in-app navigation, not a website.
    manifests.some((m) => SITE_DEPS.some((d) => !(isApp && d === 'react-router') && d in { ...m.dependencies, ...(publishable(m) ? {} : m.devDependencies) })) ||
    files.some((f) => SITE_FILES.test(f)) ||
    (!isApp && files.some((f) => /^(?:index|public\/index|src\/index)\.html$/.test(f)));

  const isProduct =
    options.cra === 'product' ? true
    : options.cra === 'site' ? false
    : isApp || manifests.some(publishable);

  return { root, pkg, deps, files, read, isSite, isProduct, truncated: files.length >= MAX_FILES, warnings };
}

const SOURCE_EXT = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html?|mdx?)$/;

/**
 * Source files with their text. Tests, fixtures, examples and code samples are left out: a test
 * that mocks an AI call is not a product feature.
 * @param {Project} project
 * @returns {SourceFile[]}
 */
export function sourceFiles(project) {
  return project.files
    .filter((f) => SOURCE_EXT.test(f) && !/(?:^|\/)(?:__tests__|__mocks__|tests?|fixtures|e2e|examples?)\//.test(f) && !/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(f))
    // Code samples shown on a docs page (code-examples.ts, snippets/) are text, not features.
    .filter((f) => !/(?:^|\/|-|_)(?:examples?|snippets?|samples?)(?:\/|\.|-|_)/i.test(f))
    // Repository docs (README, CHANGELOG, docs/) describe the project; they are not what its users see.
    .filter((f) => !/^(?:[^/]+|docs\/.+)\.mdx?$/i.test(f))
    .map((path) => ({ path, text: project.read(path) ?? '' }))
    .filter((f) => f.text);
}

/**
 * 1-based line of the first match, for report locations.
 * @param {string} text
 * @param {RegExp} re
 */
export function lineOf(text, re) {
  const m = re.exec(text);
  return m ? text.slice(0, m.index).split('\n').length : undefined;
}
