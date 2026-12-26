/**
 * Framework-agnostic JSON Schema (draft-07 subset) validator and endpoint
 * helper shared by the server, web client and mobile app.
 *
 * The canonical contract lives in shared/contract.json. Browser bundles get a
 * generated copy from scripts/generate-contract.js because Create React App
 * forbids imports outside client/src.
 */

function resolveRef(contract, ref) {
  if (!ref || !ref.startsWith('#/')) return null;
  return ref
    .slice(2)
    .split('/')
    .reduce((node, key) => (node && node[key] !== undefined ? node[key] : null), contract);
}

function matchesType(value, expected) {
  if (Array.isArray(expected)) return expected.some((type) => matchesType(value, type));
  switch (expected) {
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'array':
      return Array.isArray(value);
    case 'null':
      return value === null;
    case 'integer':
      return Number.isInteger(value);
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'string':
      return typeof value === 'string';
    default:
      return true;
  }
}

function validateValue(contract, schema, value, path = '$', seen = new Set()) {
  const errors = [];
  if (!schema || typeof schema !== 'object') return errors;

  if (schema.$ref) {
    const target = resolveRef(contract, schema.$ref);
    if (!target) return [`${path}: unresolved $ref ${schema.$ref}`];
    if (seen.has(schema.$ref)) return errors;
    const nextSeen = new Set(seen);
    nextSeen.add(schema.$ref);
    errors.push(...validateValue(contract, target, value, path, nextSeen));
  }

  if (schema.type && !matchesType(value, schema.type)) {
    errors.push(
      `${path}: expected ${Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type}, got ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}`,
    );
    return errors;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path}: expected one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum)
      errors.push(`${path}: must be >= ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum)
      errors.push(`${path}: must be <= ${schema.maximum}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength)
      errors.push(`${path}: length must be >= ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength)
      errors.push(`${path}: length must be <= ${schema.maxLength}`);
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      errors.push(`${path}: expected at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems)
      errors.push(`${path}: expected at most ${schema.maxItems} items`);
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateValue(contract, schema.items, item, `${path}[${index}]`, seen));
      });
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push(`${path}.${key}: required`);
    }
    const properties = schema.properties || {};
    for (const [key, childValue] of Object.entries(value)) {
      if (properties[key]) {
        errors.push(
          ...validateValue(contract, properties[key], childValue, `${path}.${key}`, seen),
        );
      } else if (schema.additionalProperties === false) {
        errors.push(`${path}.${key}: unexpected property`);
      } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        errors.push(
          ...validateValue(
            contract,
            schema.additionalProperties,
            childValue,
            `${path}.${key}`,
            seen,
          ),
        );
      }
    }
  }

  return errors;
}

function collectSchemas(contract) {
  return {
    ...contract.definitions,
    ...contract.requestSchemas,
    ...contract.responseSchemas,
  };
}

function checkRefs(contract) {
  const errors = [];
  const schemas = collectSchemas(contract);
  const walk = (node, label) => {
    if (!node || typeof node !== 'object') return;
    if (node.$ref && !resolveRef(contract, node.$ref)) {
      errors.push(`${label}: unresolved $ref ${node.$ref}`);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === '$ref') continue;
      if (Array.isArray(value)) value.forEach((item, i) => walk(item, `${label}.${key}[${i}]`));
      else if (value && typeof value === 'object') walk(value, `${label}.${key}`);
    }
  };
  for (const [name, schema] of Object.entries(schemas)) walk(schema, name);
  for (const [name, endpoint] of Object.entries(contract.endpoints)) {
    if (endpoint.response && !schemas[endpoint.response])
      errors.push(`${name}: unknown response schema ${endpoint.response}`);
    if (endpoint.request && !schemas[endpoint.request])
      errors.push(`${name}: unknown request schema ${endpoint.request}`);
  }
  return errors;
}

function getSchema(contract, name) {
  return collectSchemas(contract)[name] || null;
}

function validateResponse(contract, schemaName, value) {
  const schema = getSchema(contract, schemaName);
  if (!schema) return [`Unknown response schema: ${schemaName}`];
  return validateValue(contract, schema, value, schemaName);
}

function validateRequest(contract, schemaName, value) {
  const schema = getSchema(contract, schemaName);
  if (!schema) return [`Unknown request schema: ${schemaName}`];
  return validateValue(contract, schema, value, schemaName);
}

/** Build a client URL from a contract path template, e.g. /api/dashboard/summary/:userId. */
function endpoint(pathTemplate, params = {}) {
  return pathTemplate.replace(/:([A-Za-z0-9_]+)/g, (_, key) => {
    if (params[key] === undefined) throw new Error(`Missing path parameter: ${key}`);
    return encodeURIComponent(String(params[key]));
  });
}

/** Return the path template for a "METHOD /path" contract key. */
function endpointPath(contract, key) {
  const match = Object.keys(contract.endpoints).find(
    (entry) => entry === key || entry.endsWith(` ${key}`),
  );
  if (!match) throw new Error(`Unknown endpoint: ${key}`);
  return match.split(' ').slice(1).join(' ');
}

module.exports = {
  resolveRef,
  validateValue,
  checkRefs,
  getSchema,
  validateResponse,
  validateRequest,
  endpoint,
  endpointPath,
};
