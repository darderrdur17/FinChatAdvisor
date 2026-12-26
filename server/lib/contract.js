const contract = require('../../shared/contract.json');
const validator = require('../../shared/validator');

module.exports = {
  contract,
  ...validator,
  validateResponse: (schemaName, value) => validator.validateResponse(contract, schemaName, value),
  validateRequest: (schemaName, value) => validator.validateRequest(contract, schemaName, value),
  endpointPath: (key) => validator.endpointPath(contract, key),
};
