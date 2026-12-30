# Level 2 · Task 1: React frontend

The Level 1 catalogue rebuilt with React and Vite, with accounts, roles and pagination.

Start the [backend](../backend) first, then:

```bash
npm install
npm run dev      # http://localhost:5174
```

Vite forwards `/api` to `http://localhost:4100`. Set `API_URL` to use another address.

| File | Role |
| --- | --- |
| `src/components/ui.jsx` | Reusable button, field, modal, loading and error components |
| `src/components/ProductCard.jsx`, `ProductForm.jsx` | Product display and add/edit form |
| `src/auth.jsx` | Shares the logged-in user through React context |
| `src/useApi.js` | Loads data, tracks loading and errors, cancels outdated requests |
| `src/pages/` | Products, login/signup and admin user pages |
