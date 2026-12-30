// In-memory storage. Data resets when the server restarts; Level 2 replaces this with PostgreSQL.
const sampleProducts = [
  { name: 'Mechanical Keyboard', description: 'Hot-swappable switches, 75% layout', category: 'Accessories', price: 89.99, stock: 24 },
  { name: 'USB-C Hub', description: '7 ports with 100 W pass-through charging', category: 'Accessories', price: 39.5, stock: 60 },
  { name: '27" 4K Monitor', description: 'IPS panel, USB-C input', category: 'Displays', price: 329, stock: 8 },
  { name: 'Laptop Stand', description: 'Adjustable aluminium stand', category: 'Furniture', price: 45, stock: 0 },
];

export function createProductStore(initial = sampleProducts) {
  const products = new Map();
  let nextId = 1;

  function create(data) {
    const now = new Date().toISOString();
    const product = { id: nextId++, ...data, createdAt: now, updatedAt: now };
    products.set(product.id, product);
    return product;
  }

  initial.forEach(create);

  return {
    create,

    list({ search, category } = {}) {
      const term = search?.toLowerCase();
      return [...products.values()].filter(
        (product) =>
          (!term || `${product.name} ${product.description}`.toLowerCase().includes(term)) &&
          (!category || product.category.toLowerCase() === category.toLowerCase()),
      );
    },

    get: (id) => products.get(id),

    update(id, changes) {
      const product = { ...products.get(id), ...changes, updatedAt: new Date().toISOString() };
      products.set(id, product);
      return product;
    },

    remove: (id) => products.delete(id),
  };
}
