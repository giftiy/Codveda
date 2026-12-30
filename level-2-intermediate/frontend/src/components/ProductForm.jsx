import { useState } from 'react';
import { api } from '../api.js';
import { Button, ErrorMessage, Field, Modal } from './ui.jsx';

const toNumber = (text) => (text === '' ? undefined : Number(text));

export function ProductForm({ product, categories, onClose, onSaved }) {
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const details = error?.details ?? {};

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const body = { ...values, price: toNumber(values.price), stock: toNumber(values.stock) };

    setSaving(true);
    setError(null);
    try {
      await api(product ? `/products/${product.id}` : '/products', { method: product ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (failure) {
      setError(failure);
      setSaving(false);
    }
  }

  return (
    <Modal title={product ? 'Edit product' : 'Add product'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Name" name="name" maxLength={100} defaultValue={product?.name} error={details.name} />
        <Field label="Description" name="description" as="textarea" rows={3} maxLength={500} defaultValue={product?.description} error={details.description} />
        <Field label="Category" name="category" maxLength={50} list="categories" defaultValue={product?.category.name} error={details.category} />
        <datalist id="categories">
          {categories.map((category) => <option key={category.id} value={category.name} />)}
        </datalist>
        <div className="field-row">
          <Field label="Price (USD)" name="price" type="number" min="0" step="0.01" defaultValue={product?.price} error={details.price} />
          <Field label="Stock" name="stock" type="number" min="0" step="1" defaultValue={product?.stock} error={details.stock} />
        </div>
        <ErrorMessage error={error} />
        <div className="actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" busy={saving}>{saving ? 'Saving…' : 'Save product'}</Button>
        </div>
      </form>
    </Modal>
  );
}
