import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { Project, Task, User } from './models.js';
import { createMessage } from './services/messages.js';
import { addMember, createProject } from './services/projects.js';
import { createTask } from './services/tasks.js';

// These passwords are public. The accounts are only created when DEMO_MODE=true, and none is an admin.
export const demoAccounts = [
  { name: 'Abdi', email: 'abdi@example.com', password: 'Demo12345', about: 'project owner' },
  { name: 'Sara', email: 'sara@example.com', password: 'Demo12345', about: 'team member' },
];

export const isDemoAccount = (user) => config.demoMode && demoAccounts.some(({ email }) => email === user.email);

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * DAY);
const inDays = (days) => daysAgo(-days).toISOString().slice(0, 10);

// `due` is in days from today. `addedAgo` and `doneAgo` are days before today; `doneAgo` marks a task as finished.
const projects = [
  {
    name: 'Website launch',
    description: 'Everything needed before the new site goes live',
    tasks: [
      { title: 'Write page content', assignee: 'sara', due: -2, addedAgo: 12, doneAgo: 3 },
      { title: 'Choose colors and fonts', assignee: 'sara', due: -6, addedAgo: 12, doneAgo: 6 },
      { title: 'Buy the domain name', assignee: 'abdi', due: -8, addedAgo: 13, doneAgo: 9 },
      { title: 'Design homepage', description: 'Desktop and mobile versions', status: 'in_progress', priority: 'high', assignee: 'sara', due: 1, addedAgo: 8 },
      { title: 'Set up hosting', priority: 'high', assignee: 'abdi', due: -1, addedAgo: 5 },
      { title: 'Test on different phones', priority: 'low', due: 6, addedAgo: 2 },
    ],
    messages: [
      ['abdi', 'Hi Sara, how is the homepage going?'],
      ['sara', 'The desktop version is ready. I am working on mobile now.'],
    ],
  },
  {
    name: 'Mobile app',
    description: 'First version of the customer app',
    tasks: [
      { title: 'Interview five customers', assignee: 'abdi', due: -9, addedAgo: 13, doneAgo: 11 },
      { title: 'Draw the main screens', assignee: 'sara', due: -4, addedAgo: 10, doneAgo: 5 },
      { title: 'Agree on the feature list', assignee: 'abdi', due: -4, addedAgo: 10, doneAgo: 5 },
      { title: 'Build the login screen', assignee: 'abdi', due: 0, addedAgo: 7, doneAgo: 1 },
      { title: 'Connect the app to the API', status: 'in_progress', priority: 'high', assignee: 'abdi', due: 3, addedAgo: 4 },
      { title: 'Prepare store screenshots', assignee: 'sara', due: 12, addedAgo: 4 },
      { title: 'Write the privacy policy', priority: 'low', due: 14, addedAgo: 1 },
    ],
    messages: [['abdi', 'Login works. Next is the API connection.']],
  },
];

/** Creates the demo accounts and any sample project that is missing. Existing data is not changed. */
export async function seedDemo() {
  const users = {};
  for (const { name, email, password } of demoAccounts) {
    let user = await User.findOne({ where: { email } });
    user ??= await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    users[name.toLowerCase()] = user;
  }

  for (const { name, description, tasks, messages } of projects) {
    if (await Project.findOne({ where: { name, ownerId: users.abdi.id } })) continue;
    const { id } = await createProject(users.abdi, { name, description });
    await addMember(users.abdi, id, { email: users.sara.email });

    for (const { assignee, due, addedAgo, doneAgo, ...fields } of tasks) {
      const task = await createTask(users.abdi, id, {
        ...fields,
        ...(doneAgo && { status: 'done' }),
        assigneeId: users[assignee]?.id ?? null,
        dueDate: inDays(due),
      });
      await Task.update(
        { createdAt: daysAgo(addedAgo), ...(doneAgo && { completedAt: daysAgo(doneAgo) }) },
        { where: { id: task.id }, silent: true },
      );
    }
    for (const [author, body] of messages) await createMessage(users[author], id, body);
  }
}
