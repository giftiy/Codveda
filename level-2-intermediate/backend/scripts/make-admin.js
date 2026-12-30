// Usage: npm run make-admin -- person@example.com
import { sequelize, User } from '../src/models/index.js';

const email = process.argv[2]?.trim().toLowerCase();
const [updated] = email ? await User.update({ role: 'admin' }, { where: { email } }) : [0];
console.log(updated ? `${email} is now an admin` : 'No user found. Sign up first, then pass that email address.');
if (!updated) process.exitCode = 1;
await sequelize.close();
