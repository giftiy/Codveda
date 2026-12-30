import { ArrowRight, Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Brand } from '../components/Brand.jsx';
import { Button } from '../components/ui.jsx';
import { useApi } from '../useApi.js';
import './landing.css';

const COLUMNS = ['To do', 'In progress', 'Done'];
const START = [
  { id: 1, title: 'Set up hosting', person: 'Abdi', column: 0 },
  { id: 2, title: 'Test on different phones', person: 'Sara', column: 0 },
  { id: 3, title: 'Design homepage', person: 'Sara', column: 1 },
  { id: 4, title: 'Write page content', person: 'Sara', column: 2 },
];

/** A small working board, so visitors can try the idea before signing up. */
function SampleBoard() {
  const [tasks, setTasks] = useState(START);
  const [news, setNews] = useState('Try it: move a task to the next column.');

  function move(task) {
    const column = (task.column + 1) % COLUMNS.length;
    setTasks(tasks.map((item) => (item.id === task.id ? { ...item, column } : item)));
    setNews(`You moved “${task.title}” to ${COLUMNS[column]}. In a project, your team sees this at once.`);
  }

  return (
    <div className="sample" role="group" aria-label="Sample task board">
      <div className="sample-columns">
        {COLUMNS.map((name, column) => (
          <div key={name}>
            <h2>{name}</h2>
            <ul>
              {tasks.filter((task) => task.column === column).map((task) => (
                <li key={task.id}>
                  <span>{task.title}</span>
                  <Avatar name={task.person} />
                  <button type="button" onClick={() => move(task)} aria-label={`Move ${task.title} to ${COLUMNS[(column + 1) % 3]}`}>
                    {column === 2 ? 'Reopen' : 'Move'}<ArrowRight size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p role="status">{news}</p>
    </div>
  );
}

const PERMISSIONS = [
  ['Open the project and chat', true, true, true],
  ['Create, edit and move tasks', true, true, true],
  ['Delete tasks', 'Their own', true, true],
  ['Add and remove people', false, true, true],
  ['Edit or delete the project', false, true, true],
  ['Change user roles', false, false, true],
];

function Permission({ value }) {
  if (typeof value === 'string') return value;
  const Icon = value ? Check : Minus;
  return <Icon size={18} className={value ? 'yes' : 'no'} role="img" aria-label={value ? 'Yes' : 'No'} />;
}

export default function LandingPage() {
  const { login } = useAuth();
  const demo = useApi('/auth/demo').data?.data[0];
  const [demoError, setDemoError] = useState(null);

  const secondary = demo
    ? <Button variant="ghost" onClick={() => login(demo).catch(setDemoError)}>Try the demo</Button>
    : <Link className="button ghost" to="/login">Log in</Link>;

  return (
    <div className="landing">
      <div className="hero">
        <header className="wrap">
          <Brand />
          <nav aria-label="Main">
            <a href="#features">Features</a>
            <a href="#roles">Roles</a>
            <a href="#start">How to start</a>
            <Link to="/login">Log in</Link>
          </nav>
        </header>
        <div className="wrap hero-text">
          <h1>See your team’s work as it happens</h1>
          <p>
            TeamBoard keeps projects, tasks and conversation in one place. When someone moves a task or sends
            a message, everyone in the project sees it right away.
          </p>
          <div className="cta">
            <Link className="button sun" to="/signup">Create an account</Link>
            {secondary}
          </div>
          {demoError && <p role="alert">{demoError.message}</p>}
        </div>
      </div>
      <div className="wrap"><SampleBoard /></div>

      <main>
        <section id="features" className="wrap feature">
          <div>
            <h2>Talk next to the tasks</h2>
            <p>Every project has its own chat, beside the board. Questions and answers stay with the work, and anyone who joins later can read them.</p>
          </div>
          <div className="sample-chat" aria-hidden="true">
            <p><strong>Abdi</strong>Hi Sara, how is the homepage going?</p>
            <p className="own"><strong>Sara</strong>The desktop version is ready. I am working on mobile now.</p>
          </div>
        </section>

        <section className="wrap feature flip">
          <div>
            <h2>Know what is late, and what is next</h2>
            <p>Give each task a person, a priority and a due date. Your dashboard shows what is overdue, what is coming this week and how much the team has finished.</p>
          </div>
          <ul className="sample-due" aria-hidden="true">
            <li className="late"><span>Set up hosting</span>1 day late</li>
            <li><span>Design homepage</span>Due tomorrow</li>
            <li><span>Connect the app to the API</span>Due Mar 14</li>
          </ul>
        </section>

        <section id="roles" className="roles">
          <div className="wrap">
            <h2>Everyone gets the right access</h2>
            <p>Only the people you add can open a project. The server checks these rules on every request.</p>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Permissions by role">
              <table>
                <thead><tr><th scope="col">What they can do</th><th scope="col">Member</th><th scope="col">Project owner</th><th scope="col">Admin</th></tr></thead>
                <tbody>
                  {PERMISSIONS.map(([label, ...values]) => (
                    <tr key={label}><th scope="row">{label}</th>{values.map((value, index) => <td key={index}><Permission value={value} /></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="start" className="wrap start">
          <h2>Start in three steps</h2>
          <ol>
            <li><h3>Create a project</h3><p>Give it a name and a short description.</p></li>
            <li><h3>Add your team</h3><p>Enter the email each person signed up with. They are notified immediately.</p></li>
            <li><h3>Share out the tasks</h3><p>Assign each one, set a due date and watch the board move.</p></li>
          </ol>
          <Link className="button primary" to="/signup">Create an account</Link>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <Brand />
          <p>Built for the Codveda full-stack internship.</p>
          <a href="https://github.com/giftiy/Codveda">Source code on GitHub</a>
        </div>
      </footer>
    </div>
  );
}
