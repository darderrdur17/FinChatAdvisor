#!/usr/bin/env node
/**
 * Generate browser-safe copies of the shared API contract for client/ and mobile/.
 *
 *   node scripts/generate-contract.js          # write generated modules
 *   node scripts/generate-contract.js --check  # fail if generated modules are stale
 *
 * Create React App and Metro cannot import files outside their own src/ tree,
 * so the canonical JSON Schema and validator in shared/ are emitted into each
 * app's src/lib/contract.js with JSDoc typedefs for editor type-checking.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const contractPath = path.join(root, 'shared', 'contract.json');
const validatorPath = path.join(root, 'shared', 'validator.js');
const targets = [
  path.join(root, 'client', 'src', 'lib', 'contract.js'),
  path.join(root, 'mobile', 'src', 'lib', 'contract.js'),
];

const EXPORTED = [
  'resolveRef',
  'validateValue',
  'checkRefs',
  'getSchema',
  'validateResponse',
  'validateRequest',
  'endpoint',
  'endpointPath',
];

function jsType(schema) {
  if (schema.$ref) return schema.$ref.split('/').pop();
  const type = Array.isArray(schema.type) ? schema.type : [schema.type];
  const mapped = type.map((t) => {
    if (t === 'array') {
      const items = schema.items ? jsType(schema.items) : 'unknown';
      return `Array<${items}>`;
    }
    if (t === 'object') return 'Object<string, any>';
    if (t === 'integer') return 'number';
    return t || 'any';
  });
  return mapped.join(' | ');
}

function typedefs(contract) {
  const schemas = {
    ...contract.definitions,
    ...contract.requestSchemas,
    ...contract.responseSchemas,
  };
  return Object.entries(schemas)
    .map(([name, schema]) => {
      if (schema.type === 'object' && schema.properties) {
        const lines = ['/**', ` * @typedef {object} ${name}`];
        for (const [key, prop] of Object.entries(schema.properties)) {
          lines.push(` * @property {${jsType(prop)}} ${key}`);
        }
        lines.push(' */');
        return lines.join('\n');
      }
      return `/** @typedef {${jsType(schema)}} ${name} */`;
    })
    .join('\n\n');
}

function buildModule() {
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
  const validatorSource = fs.readFileSync(validatorPath, 'utf8');
  const cut = validatorSource.indexOf('module.exports = {');
  if (cut === -1) throw new Error('shared/validator.js must end with module.exports = { ... }');
  const pureValidator = validatorSource.slice(0, cut).trimEnd();

  return [
    '/**',
    ' * AUTO-GENERATED from shared/contract.json and shared/validator.js.',
    ' * Run `node scripts/generate-contract.js` to refresh. Do not edit by hand.',
    ' */',
    '',
    typedefs(contract),
    '',
    `export const CONTRACT = ${JSON.stringify(contract, null, 2)};`,
    '',
    pureValidator,
    '',
    `export { ${EXPORTED.join(', ')} };`,
    '',
    'export default CONTRACT;',
    '',
  ].join('\n');
}

const generated = buildModule();
let stale = false;

for (const target of targets) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (current !== generated) {
    stale = true;
    if (process.argv.includes('--check')) {
      console.error(`Stale generated contract: ${path.relative(root, target)}`);
    } else {
      fs.writeFileSync(target, generated);
      console.log(`Generated ${path.relative(root, target)}`);
    }
  }
}

if (process.argv.includes('--check')) {
  if (stale) {
    console.error('Run `node scripts/generate-contract.js` to refresh generated contract modules.');
    process.exit(1);
  }
  console.log('Shared contract generated modules are up to date.');
}
