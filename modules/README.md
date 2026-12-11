# Community modules

One JSON file per shared module. `index.json` lists them with mass, weight class and the drones that can carry them. It is generated, so do not edit it.

**To add yours:** copy `template.json.txt` to `<name>.json`, fill it in and run `node modules/check.mjs`. Then open a pull request. The Build a module page can also do this for you.

The full standard is [Module Spec v1](../docs/MODULE-SPEC-v1.md). Listed means the numbers fit. It does not mean a module was built, tested or approved.

Maintainers: run `npm run modules` after merging to rebuild `index.json`.
