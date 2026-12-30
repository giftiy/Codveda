import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductForm } from '../components/ProductForm.jsx';
import { Button, ErrorMessage, Field, Loading } from '../components/ui.jsx';
import { useApi } from '../useApi.js';

export default function ProductsPage() {
  const { user } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ search: '', category: '', page: 1 });
  const [form, setForm] = useState(null); // null when closed, {} to add, { product } to edit
  const [actionError, setActionError] = useState(null);

  // Wait until typing pauses before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => (current.search === searchText ? current : { ...current, search: searchText, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const products = useApi(`/products?${new URLSearchParams(filters)}`);
  const categories = useApi('/categories');
  const { data: list } = products;

  function refresh() {
    products.reload();
    categories.reload();
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setActionError(null);
    try {
      await api(`/products/${product.id}`, { method: 'DELETE' });
      // Step back when the last product on a page is removed.
      if (list.data.length === 1 && filters.page > 1) setFilters({ ...filters, page: filters.page - 1 });
      else refresh();
    } catch (error) {
      setActionError(error);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Products</h1>
        {user && <Button variant="primary" onClick={() => setForm({})}>Add product</Button>}
      </div>

      <div className="toolbar">
        <Field label="Search" type="search" placeholder="Name or description" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
        <Field label="Category" as="select" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value, page: 1 })}>
          <option value="">All categories</option>
          {categories.data?.data.map((category) => <option key={category.id}>{category.name}</option>)}
        </Field>
      </div>

      <ErrorMessage error={actionError} />
      <ErrorMessage error={products.error} onRetry={refresh} />
      {products.loading && !list && <Loading>Loading products…</Loading>}

      {list && (
        <div aria-busy={products.loading}>
          <p className="status" role="status">{list.count === 1 ? '1 product' : `${list.count} products`}</p>
          {list.count === 0 && (
            <p className="empty">
              {filters.search || filters.category
                ? 'No products match your search.'
                : user ? 'No products yet. Add the first one.' : 'No products yet. Log in to add the first one.'}
            </p>
          )}
          <ul className="product-grid">
            {list.data.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                canEdit={user?.role === 'admin' || user?.id === product.owner.id}
                onEdit={(selected) => setForm({ product: selected })}
                onDelete={deleteProduct}
              />
            ))}
          </ul>
          {list.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <Button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
              <span>Page {list.page} of {list.pages}</span>
              <Button disabled={filters.page >= list.pages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button>
            </nav>
          )}
        </div>
      )}

      {form && (
        <ProductForm
          product={form.product}
          categories={categories.data?.data ?? []}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); refresh(); }}
        />
      )}
    </>
  );
}
