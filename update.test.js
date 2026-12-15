import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTagToComposerJson, supportsAgenticCommerce } from './update.js';

const composerJson = {
  'minimum-stability': 'stable',
  require: {
    'shopware/agentic-commerce': '^1.5',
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

test('keeps agentic commerce and deployment helper for a supported tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.7.17.1');

  assert.equal(updated.require['shopware/core'], 'v6.7.17.1');
  assert.equal(updated.require['shopware/agentic-commerce'], '^1.5');
  assert.equal(updated.require['shopware/deployment-helper'], '*');
  assert.equal(updated['minimum-stability'], 'stable');
});

test('removes only agentic commerce for an unsupported tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.7.16.2');

  assert.equal(updated.require['shopware/core'], 'v6.7.16.2');
  assert.equal('shopware/agentic-commerce' in updated.require, false);
  assert.equal(updated.require['shopware/deployment-helper'], '*');
});

test('sets RC stability for a release candidate tag', () => {
  const updated = applyTagToComposerJson(composerJson, 'v6.8.0.0-rc1');

  assert.equal(updated['minimum-stability'], 'RC');
  assert.equal('shopware/agentic-commerce' in updated.require, false);
});

test('does not mutate the input', () => {
  applyTagToComposerJson(composerJson, 'v6.6.10.34');

  assert.equal(composerJson.require['shopware/agentic-commerce'], '^1.5');
  assert.equal(composerJson.require['shopware/core'], '~v6.7.0');
});
