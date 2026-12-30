import { HttpError } from './http-error.js';

const isText = (value, max) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;

const rules = {
  name: [(value) => isText(value, 100), 'must be text between 1 and 100 characters'],
  description: [
    (value) => typeof value === 'string' && value.trim().length <= 500,
    'must be text of at most 500 characters',
  ],
  category: [(value) => isText(value, 50), 'must be text between 1 and 50 characters'],
  price: [(value) => Number.isFinite(value) && value >= 0, 'must be a number of 0 or more'],
  stock: [(value) => Number.isInteger(value) && value >= 0, 'must be a whole number of 0 or more'],
};

const defaults = { description: '', stock: 0 };

/**
 * Returns a clean product containing only known fields, or throws a 400 listing every problem.
 * With `partial`, missing fields are left out instead of being required (used by PATCH).
 */
export function validateProduct(body, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }

  const input = partial ? body : { ...defaults, ...body };
  const product = {};
  const details = {};

  for (const [field, [isValid, message]] of Object.entries(rules)) {
    const value = input[field];
    if (value === undefined) {
      if (!partial) details[field] = 'is required';
    } else if (!isValid(value)) {
      details[field] = message;
    } else {
      product[field] = typeof value === 'string' ? value.trim() : value;
    }
  }

  if (Object.keys(details).length > 0) throw new HttpError(400, 'Validation failed', details);
  if (Object.keys(product).length === 0) throw new HttpError(400, 'No valid fields to update');
  return product;
}
