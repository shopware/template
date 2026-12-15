# Shopware 6 project template

This repository contains the project template that enables you to start a new project.

## Installation and usage instructions

You can use `composer create-project shopware/production <project-name>` to create a new Shopware project.

If you want to use a specific version of Shopware, you can specify the version in the command like this:

```bash
composer create-project shopware/production:6.6.0.0 <project-name>
```

## Bundled packages

From Shopware 6.7.17.0 on, the template requires `shopware/agentic-commerce` and `shopware/deployment-helper`.
On the first `vendor/bin/shopware-deployment-helper run`, the Deployment Helper installs and activates the Agentic Commerce plugin.
The hook in `.config/shopware-project.yml` then runs `bin/console sales-channel:file:enable --all`, so every sales channel serves `/llms.txt`.
After `bin/console system:install`, the plugin is listed in the extension management and can be activated there.

The plugin is distributed without a compiled Administration.
Run `bin/build-administration.sh` or `shopware-cli project ci` to build it.

To opt out, run `composer remove shopware/agentic-commerce` and delete `.config/shopware-project.yml`.

## Documentation

Please refer to the
[documentation](https://developer.shopware.com/docs/guides/installation/template)
for instructions on how to use this template.
