import { createApp } from './app.js';

const port = process.env.PORT ?? 4000;

createApp().listen(port, (error) => {
  if (error) throw error;
  console.log(`Product API listening on http://localhost:${port}/api/products`);
});
