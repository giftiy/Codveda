import { Router } from 'express';
import { Op } from 'sequelize';
import { HttpError } from '../http-error.js';
import { requireAuth } from '../middleware/auth.js';
import { Category, Product, User } from '../models/index.js';
import { idSchema, productPatchSchema, productQuerySchema, productSchema } from '../validation.js';

// Joins load the category and owner in the same query as the products.
const include = [
  { model: Category, as: 'category', attributes: ['id', 'name'] },
  { model: User, as: 'owner', attributes: ['id', 'name'] },
];

// Makes % and _ in a search match literally instead of acting as wildcards.
const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

async function findProduct(rawId) {
  const product = await Product.findByPk(idSchema.parse(rawId), { include });
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
}

function assertCanEdit(user, product) {
  if (user.role !== 'admin' && product.ownerId !== user.id) {
    throw new HttpError(403, 'Only the owner or an admin can change this product');
  }
}

/** Replaces the category name sent by the client with the id of a stored category. */
async function withCategoryId({ category, ...fields }) {
  if (category === undefined) return fields;
  const [row] = await Category.findOrCreate({ where: { name: category } });
  return { ...fields, categoryId: row.id };
}

export const productRouter = Router();

productRouter.get('/', async (req, res) => {
  const { search, category, page, limit } = productQuerySchema.parse(req.query);
  const where = {};
  if (search) {
    const term = { [Op.iLike]: `%${escapeLike(search)}%` };
    where[Op.or] = [{ name: term }, { description: term }];
  }
  if (category) where['$category.name$'] = category;

  const { rows, count } = await Product.findAndCountAll({
    where,
    include,
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ data: rows, page, pages: Math.max(1, Math.ceil(count / limit)), count });
});

productRouter.get('/:id', async (req, res) => res.json({ data: await findProduct(req.params.id) }));

productRouter.post('/', requireAuth, async (req, res) => {
  const fields = await withCategoryId(productSchema.parse(req.body));
  const { id } = await Product.create({ ...fields, ownerId: req.user.id });
  res.status(201).location(`/api/products/${id}`).json({ data: await findProduct(id) });
});

productRouter.patch('/:id', requireAuth, async (req, res) => {
  const changes = productPatchSchema.parse(req.body);
  const product = await findProduct(req.params.id);
  assertCanEdit(req.user, product);

  await product.update(await withCategoryId(changes));
  res.json({ data: await findProduct(product.id) });
});

productRouter.delete('/:id', requireAuth, async (req, res) => {
  const product = await findProduct(req.params.id);
  assertCanEdit(req.user, product);
  await product.destroy();
  res.status(204).end();
});

export const categoryRouter = Router();

categoryRouter.get('/', async (req, res) => {
  res.json({ data: await Category.findAll({ order: [['name', 'ASC']] }) });
});
