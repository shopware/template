# Shopware 6 project template

This repository contains the project template that enables you to start a new project.

## Installation and usage instructions

You can use `composer create-project shopware/production <project-name>` to create a new Shopware project.

If you want to use a specific version of Shopware, you can specify the version in the command like this:

```bash
composer create-project shopware/production:6.6.0.0 <project-name>
```

## Bundled packages

For Shopware 6.6 and later, the template requires `shopware/deployment-helper`.
For Shopware 6.7.17.0 and later 6.7 versions, it also requires `shopware/agentic-commerce`.
Template releases created before these packages were added, such as 6.7.17.1, contain neither.

### Agentic Commerce plugin

On the first `vendor/bin/shopware-deployment-helper run`, the Deployment Helper installs and activates the Agentic Commerce plugin.
After `bin/console system:install`, the plugin is listed in the extension management and can be activated there.

To opt out before the first installation, run `composer remove shopware/agentic-commerce`.
In an installed shop, uninstall the plugin before you remove the package, see [Removing an extension](https://developer.shopware.com/docs/guides/hosting/installation-updates/deployments/deployment-helper/extensions.html#removing-an-extension).

### AI discoverability files

The hook in `.shopware-project.yml` runs `bin/console sales-channel:file:enable --all` once, on the first Deployment Helper run.
This is a core command and does not depend on the Agentic Commerce plugin.
From then on, the existing Storefront and Headless sales channels serve `/llms.txt` and `/AGENTS.md`.
Run the command again for sales channels that you add later.

The hook exists because the Deployment Helper marks the First Run Wizard as completed.
From Shopware 6.7.18.0 on, the First Run Wizard offers the same option after `bin/console system:install`.

To keep the files disabled, remove the hook from `.shopware-project.yml` before the first installation.
In an installed shop, disable the files in the sales channel settings.

The Deployment Helper reads only one config file.
`.config/shopware-project.yml` and `.shopware-project.yaml`, which `shopware/paas-meta` adds, take precedence over `.shopware-project.yml`.
If your project has one of them, copy the hook into that file.

## Documentation

Please refer to the
[documentation](https://developer.shopware.com/docs/guides/installation/template)
for instructions on how to use this template.
