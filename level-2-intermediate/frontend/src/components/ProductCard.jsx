import { Button } from './ui.jsx';

const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function ProductCard({ product, canEdit, onEdit, onDelete }) {
  return (
    <li className="product-card">
      <p className="category">{product.category.name}</p>
      <h2>{product.name}</h2>
      <p className="description">{product.description}</p>
      <p className="price">{formatPrice.format(product.price)}</p>
      <p className={product.stock === 0 ? 'stock out' : 'stock'}>
        {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
      </p>
      <p className="owner">Added by {product.owner.name}</p>
      {canEdit && (
        <div className="actions start">
          <Button aria-label={`Edit ${product.name}`} onClick={() => onEdit(product)}>Edit</Button>
          <Button aria-label={`Delete ${product.name}`} variant="danger" onClick={() => onDelete(product)}>Delete</Button>
        </div>
      )}
    </li>
  );
}
