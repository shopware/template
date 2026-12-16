#!/usr/bin/env node

import fs from 'fs';
import { execFileSync } from 'child_process';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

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
  const composerJson = JSON.parse(fs.readFileSync('composer.json', 'utf8'));
  composerJson['minimum-stability'] = /-rc/i.test(name) ? 'RC' : 'stable';
  composerJson.require['shopware/core'] = name;
  fs.writeFileSync('composer.json', JSON.stringify(composerJson, null, 2));

  git('add', 'composer.json');
  git('commit', '-m', `Update shopware/core to ${name}`);
  git('tag', '-m', `Release: ${name}`, name);
  git('reset', '--hard', 'origin/trunk');

  console.log(`Successfully processed tag: ${name}`);
}
