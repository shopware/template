#!/usr/bin/env node

import fs from 'fs';
import { execSync } from 'child_process';
import { pathToFileURL } from 'url';

const AGENTIC_COMMERCE_PACKAGE = 'shopware/agentic-commerce';
const DEPLOYMENT_HOOK_CONFIG = '.config/shopware-project.yml';
// The deployment hook calls `sales-channel:file:enable`, which shopware/core ships since 6.7.17.0.
// The plugin's own shopware/core constraint ends before 6.8.
const AGENTIC_COMMERCE_MIN_CORE = [6, 7, 17, 0];
const AGENTIC_COMMERCE_MAX_CORE_EXCLUSIVE = [6, 8, 0, 0];

const headers = {
  'User-Agent': 'shopware tag updater',
}

if (process.env.GITHUB_TOKEN) {
  headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
}

function parseVersion(tagName) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)\.(\d+)/.exec(tagName);

  return match ? match.slice(1).map(Number) : null;
}

function compareVersions(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return a[i] - b[i];
    }
  }

  return 0;
}

export function supportsAgenticCommerce(tagName) {
  const version = parseVersion(tagName);

  if (version === null) {
    return false;
  }

  return compareVersions(version, AGENTIC_COMMERCE_MIN_CORE) >= 0
    && compareVersions(version, AGENTIC_COMMERCE_MAX_CORE_EXCLUSIVE) < 0;
}

export function applyTagToComposerJson(composerJson, tagName) {
  const updated = structuredClone(composerJson);

  updated['minimum-stability'] = tagName.includes('rc') ? 'RC' : 'stable';
  updated.require['shopware/core'] = tagName;

  if (!supportsAgenticCommerce(tagName)) {
    delete updated.require[AGENTIC_COMMERCE_PACKAGE];
  }

  return updated;
}

/**
 * Update Shopware core to latest version
 *
 * This script:
 * 1. Fetches all tags from Shopware core repository
 * 2. For each tag, checks if it already exists in the local git repository
 * 3. If not, updates composer.json, commits changes, tags, and resets to trunk
 */
async function update() {
  try {
    // Fetch tags from GitHub
    const response = await fetch('https://api.github.com/repos/shopware/core/tags?per_page=50', {
      headers
    });
    const tags = await response.json();

    // Process each tag
    for (const item of tags) {
      try {
        // Check if tag already exists in the repo
        execSync(`git rev-parse ${item.name}`, { stdio: 'pipe' });
        console.log(`Tag ${item.name} already exists, skipping...`);
      } catch (error) {
        // Tag doesn't exist, proceed with update
        console.log(`Processing new tag: ${item.name}`);

        const composerJsonPath = './composer.json';
        const composerJson = applyTagToComposerJson(
          JSON.parse(fs.readFileSync(composerJsonPath, 'utf8')),
          item.name,
        );

        fs.writeFileSync(composerJsonPath, JSON.stringify(composerJson, null, 2));

        // Git operations
        execSync('git add composer.json');
        if (!supportsAgenticCommerce(item.name)) {
          execSync(`git rm -q --ignore-unmatch ${DEPLOYMENT_HOOK_CONFIG}`);
        }
        execSync(`git commit -m "Update shopware/core to ${item.name}"`, {stdio: 'inherit'});
        execSync(`git tag -m "Release: ${item.name}" ${item.name}`, {stdio: 'inherit'});
        execSync('git reset --hard origin/trunk', {stdio: 'inherit'});

        console.log(`Successfully processed tag: ${item.name}`);
      }
    }
  } catch (error) {
    console.error('An error occurred:', error);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await update();
}
