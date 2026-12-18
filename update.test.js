import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { applyTagToComposerJson, createTag, supportsAgenticCommerce, supportsDeploymentHelper } from './update.js';

const projectDir = import.meta.dirname;

const composerJson = {
  'minimum-stability': 'stable',
  require: {
    'shopware/agentic-commerce': '^1.6',
    'shopware/core': '~v6.7.0',
    'shopware/deployment-helper': '*',
  },
};

for (const [tagName, expected] of [
  ['v6.6.10.34', false],
  ['v6.7.15.1', false],
  ['v6.7.16.2', false],
  ['v6.7.16.3', false],
  ['v6.7.17.0', true],
  ['v6.7.17.1', true],
  ['v6.7.18.0', true],
  ['v6.7.17.0-rc1', true],
  ['v6.8.0.0-rc1', false],
  ['v6.8.0.0', false],
  ['not-a-version', false],
]) {
  test(`supportsAgenticCommerce(${tagName}) is ${expected}`, () => {
    assert.equal(supportsAgenticCommerce(tagName), expected);
  });
}

for (const [tagName, expected] of [
  ['v6.5.8.20', false],
  ['v6.6.0.0-rc1', true],
  ['v6.6.10.34', true],
  ['v6.7.17.1', true],
  ['v6.8.0.0', true],
  ['not-a-version', false],
]) {
  test(`supportsDeploymentHelper(${tagName}) is ${expected}`, () => {
    assert.equal(supportsDeploymentHelper(tagName), expected);
  });
}

test('keeps agentic commerce and deployment helper for a supported tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.7.17.1');

  assert.equal(updated.require['shopware/core'], 'v6.7.17.1');
  assert.equal(updated.require['shopware/agentic-commerce'], '^1.6');
  assert.equal(updated.require['shopware/deployment-helper'], '*');
  assert.equal(updated['minimum-stability'], 'stable');
});

test('removes only agentic commerce for an unsupported tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.7.16.2');

  assert.equal(updated.require['shopware/core'], 'v6.7.16.2');
  assert.equal('shopware/agentic-commerce' in updated.require, false);
  assert.equal(updated.require['shopware/deployment-helper'], '*');
});

test('removes both packages for a tag that still supports PHP 8.1', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.5.8.20');

  assert.deepEqual(updated.require, { 'shopware/core': 'v6.5.8.20' });
});

test('sets RC stability for a release candidate tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.8.0.0-rc1');

  assert.equal(updated['minimum-stability'], 'RC');
  assert.equal('shopware/agentic-commerce' in updated.require, false);
});

test('does not mutate the input', () => {
  applyTagToComposerJson(composerJson, 'v6.6.10.34');

  assert.equal(composerJson.require['shopware/agentic-commerce'], '^1.6');
  assert.equal(composerJson.require['shopware/core'], '~v6.7.0');
});

test('ships the deployment hook only in tags that support agentic commerce', (t) => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'template-tags-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  const originalCwd = process.cwd();
  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(repo, { recursive: true, force: true });
  });

  for (const file of ['composer.json', '.shopware-project.yml']) {
    fs.copyFileSync(path.join(projectDir, file), path.join(repo, file));
  }
  git('init', '-q');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgSign', 'false');
  git('config', 'tag.gpgSign', 'false');
  git('add', '.');
  git('commit', '-q', '-m', 'Initial commit');
  git('update-ref', 'refs/remotes/origin/trunk', 'HEAD');
  process.chdir(repo);

  const filesByTag = {};
  for (const tagName of ['v6.6.10.34', 'v6.7.17.1', 'v6.8.0.0-rc1']) {
    createTag(tagName);
    filesByTag[tagName] = git('ls-tree', '--name-only', tagName).split('\n');
  }

  assert.deepEqual(filesByTag, {
    'v6.6.10.34': ['composer.json'],
    'v6.7.17.1': ['.shopware-project.yml', 'composer.json'],
    'v6.8.0.0-rc1': ['composer.json'],
  });
  assert.equal(git('status', '--porcelain'), '');
});
