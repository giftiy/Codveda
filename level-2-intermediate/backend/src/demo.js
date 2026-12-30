import bcrypt from 'bcryptjs';
import { Category, Product, User } from './models/index.js';

// These passwords are public. The accounts are only created when DEMO_MODE=true.
export const demoAccounts = [
  { name: 'Abdi', email: 'abdi@example.com', password: 'Demo12345', role: 'user', about: 'can change own products' },
  { name: 'Hana', email: 'hana@example.com', password: 'Demo12345', role: 'admin', about: 'admin, can change everything' },
];

const products = [
  { name: 'Mechanical Keyboard', description: 'Hot-swappable switches, 75% layout', category: 'Accessories', price: 89.99, stock: 24, owner: 0 },
  { name: 'USB-C Hub', description: '7 ports with 100 W pass-through charging', category: 'Accessories', price: 39.5, stock: 60, owner: 0 },
  { name: '27" 4K Monitor', description: 'IPS panel, USB-C input', category: 'Displays', price: 329, stock: 8, owner: 1 },
  { name: 'Laptop Stand', description: 'Adjustable aluminium stand', category: 'Furniture', price: 45, stock: 0, owner: 1 },
];

/** Creates the demo accounts and sample products. Does nothing if they already exist. */
export async function seedDemo() {
  const results = [];
  for (const { name, email, password, role } of demoAccounts) {
    const passwordHash = await bcrypt.hash(password, 12);
    results.push(await User.findOrCreate({ where: { email }, defaults: { name, passwordHash, role } }));
  }
  if (!results.every(([, created]) => created)) return;

  for (const { category, owner, ...fields } of products) {
    const [{ id }] = await Category.findOrCreate({ where: { name: category } });
    await Product.create({ ...fields, categoryId: id, ownerId: results[owner][0].id });
  }
}
