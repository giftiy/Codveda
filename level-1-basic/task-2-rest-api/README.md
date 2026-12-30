# Level 1 · Task 2: REST API

A product catalogue API built with Node.js and Express. Data is kept in memory, so it resets on restart.

```bash
npm install
npm start      # http://localhost:4000
npm test
```

| Method | Route | Description | Success |
| --- | --- | --- | --- |
| GET | `/api/products` | List; supports `?search=` and `?category=` | 200 |
| GET | `/api/products/:id` | Get one | 200 |
| POST | `/api/products` | Create | 201 |
| PUT | `/api/products/:id` | Replace | 200 |
| PATCH | `/api/products/:id` | Update some fields | 200 |
| DELETE | `/api/products/:id` | Delete | 204 |

Successful responses return `{ "data": ... }`. Errors share one format:

```json
{ "error": { "message": "Validation failed", "details": { "price": "must be a number of 0 or more" } } }
```

Invalid input returns 400, a missing product or route 404, and an unexpected failure 500.

## Testing with Postman

Import `postman/product-api.postman_collection.json`, start the server and run the collection in order.
Each request checks its own status code.
