#!/usr/bin/env node

import fs from 'fs';
import { execFileSync } from 'child_process';
import { pathToFileURL } from 'url';

const AGENTIC_COMMERCE_PACKAGE = 'shopware/agentic-commerce';
const DEPLOYMENT_HELPER_PACKAGE = 'shopware/deployment-helper';
// The Deployment Helper reads only the first config file it finds, and this path comes last.
// `.config/shopware-project.yml` would hide the `.shopware-project.yaml` of the shopware/paas-meta recipe.
const DEPLOYMENT_HOOK_CONFIG = '.shopware-project.yml';
// The deployment hook calls `sales-channel:file:enable`, which shopware/core ships since 6.7.17.0.
// The plugin's own shopware/core constraint ends before 6.8.
const AGENTIC_COMMERCE_MIN_CORE = [6, 7, 17, 0];
const AGENTIC_COMMERCE_MAX_CORE_EXCLUSIVE = [6, 8, 0, 0];
// The Deployment Helper requires PHP 8.2, shopware/core 6.5 still supports PHP 8.1.
const DEPLOYMENT_HELPER_MIN_CORE = [6, 6, 0, 0];

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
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

export function supportsDeploymentHelper(tagName) {
  const version = parseVersion(tagName);

  return version !== null && compareVersions(version, DEPLOYMENT_HELPER_MIN_CORE) >= 0;
}

export function applyTagToComposerJson(composerJson, tagName) {
  const updated = structuredClone(composerJson);

  updated['minimum-stability'] = /-rc/i.test(tagName) ? 'RC' : 'stable';
  updated.require['shopware/core'] = tagName;

  if (!supportsAgenticCommerce(tagName)) {
    delete updated.require[AGENTIC_COMMERCE_PACKAGE];
  }

  if (!supportsDeploymentHelper(tagName)) {
    delete updated.require[DEPLOYMENT_HELPER_PACKAGE];
  }

  return updated;
}

export function createTag(name) {
  const composerJson = applyTagToComposerJson(JSON.parse(fs.readFileSync('composer.json', 'utf8')), name);
  fs.writeFileSync('composer.json', JSON.stringify(composerJson, null, 2));

  git('add', 'composer.json');
  if (!supportsAgenticCommerce(name)) {
    git('rm', '-q', DEPLOYMENT_HOOK_CONFIG);
  }
  git('commit', '-m', `Update shopware/core to ${name}`);
  git('tag', '-m', `Release: ${name}`, name);
  git('reset', '--hard', 'origin/trunk');
}

function update() {
  // Compare all tags so newer release lines can't crowd out maintenance releases.
  const coreRefs = git('ls-remote', '--tags', '--refs', 'https://github.com/shopware/core.git');
  const existingTags = new Set(git('tag', '--list').split('\n'));

  // Mirror stable and RC tags, skipping legacy tags like 6.4.8.1 and v6.0.0+ea2.
  const releaseTag = /\trefs\/tags\/(v\d+\.\d+\.\d+(?:\.\d+)?(?:-rc\d+)?)$/gim;
  for (const [, name] of coreRefs.matchAll(releaseTag)) {
    if (existingTags.has(name)) {
      continue;
    }

    console.log(`Processing new tag: ${name}`);
    createTag(name);
    console.log(`Successfully processed tag: ${name}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  update();
}
