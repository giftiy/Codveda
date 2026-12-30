import bcrypt from 'bcryptjs';
import { User } from './models.js';
import { createMessage } from './services/messages.js';
import { addMember, createProject } from './services/projects.js';
import { createTask } from './services/tasks.js';

// These passwords are public. The accounts are only created when DEMO_MODE=true, and none is an admin.
export const demoAccounts = [
  { name: 'Abdi', email: 'abdi@example.com', password: 'Demo12345', about: 'project owner' },
  { name: 'Sara', email: 'sara@example.com', password: 'Demo12345', about: 'team member' },
];

/** Creates the demo accounts and a sample project. Does nothing if they already exist. */
export async function seedDemo() {
  const results = [];
  for (const { name, email, password } of demoAccounts) {
    const passwordHash = await bcrypt.hash(password, 12);
    results.push(await User.findOrCreate({ where: { email }, defaults: { name, passwordHash } }));
  }
  if (!results.every(([, created]) => created)) return;

  const [abdi, sara] = results.map(([user]) => user);
  const { id } = await createProject(abdi, {
    name: 'Website launch',
    description: 'Everything needed before the new site goes live',
  });
  await addMember(abdi, id, { email: sara.email });

  await createTask(abdi, id, { title: 'Write page content', status: 'done', assigneeId: sara.id });
  await createTask(abdi, id, { title: 'Design homepage', description: 'Desktop and mobile versions', status: 'in_progress', priority: 'high', assigneeId: sara.id });
  await createTask(sara, id, { title: 'Set up the domain name', priority: 'high', assigneeId: abdi.id });
  await createTask(sara, id, { title: 'Test on different phones', priority: 'low' });

  await createMessage(abdi, id, 'Hi Sara, how is the homepage going?');
  await createMessage(sara, id, 'The desktop version is ready. I am working on mobile now.');
}
