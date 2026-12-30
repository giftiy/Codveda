import { Router } from 'express';
import { HttpError } from './http-error.js';
import { validateProduct } from './validate-product.js';

const asText = (value) => (typeof value === 'string' ? value : undefined);

export function createProductRouter(store) {
  const router = Router();

  // Runs before every route containing :id, so handlers can rely on req.product.
  router.param('id', (req, res, next, value) => {
    if (!/^\d+$/.test(value)) throw new HttpError(400, 'Product id must be a positive whole number');
    req.product = store.get(Number(value));
    if (!req.product) throw new HttpError(404, `Product ${value} not found`);
    next();
  });

  router.get('/', (req, res) => {
    const data = store.list({ search: asText(req.query.search), category: asText(req.query.category) });
    res.json({ data, count: data.length });
  });

  router.get('/:id', (req, res) => res.json({ data: req.product }));

  router.post('/', (req, res) => {
    const product = store.create(validateProduct(req.body));
    res.status(201).location(`/api/products/${product.id}`).json({ data: product });
  });

  router.put('/:id', (req, res) => {
    res.json({ data: store.update(req.product.id, validateProduct(req.body)) });
  });

  router.patch('/:id', (req, res) => {
    res.json({ data: store.update(req.product.id, validateProduct(req.body, { partial: true })) });
  });

  router.delete('/:id', (req, res) => {
    store.remove(req.product.id);
    res.status(204).end();
  });

  return router;
}
