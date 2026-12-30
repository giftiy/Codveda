import { ArrowRight, Bell, Check, CircleCheckBig, Minus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Brand } from '../components/Brand.jsx';
import { Footer } from '../components/Footer.jsx';
import { Button } from '../components/ui.jsx';
import planningPhoto from '../images/planning.webp';
import teamworkPhoto from '../images/teamwork.webp';
import { animateUpdate, prefersReducedMotion, Reveal, useInView } from '../motion.jsx';
import { useApi } from '../useApi.js';
import './landing.css';

const COLUMNS = ['To do', 'In progress', 'Done'];
const START = [
  { id: 1, title: 'Set up hosting', person: 'Abdi', column: 0 },
  { id: 2, title: 'Test on different phones', person: 'Sara', column: 0 },
  { id: 3, title: 'Design homepage', person: 'Sara', column: 1 },
  { id: 4, title: 'Write page content', person: 'Sara', column: 2 },
];

// What "Sara" does on the sample board when it scrolls into view: [task id, new column].
const SCRIPT = [[3, 2], [1, 1]];

/** A small working board. It shows two live changes, then waits for the visitor to try it. */
function SampleBoard() {
  const [ref, inView] = useInView(0.5);
  const [tasks, setTasks] = useState(START);
  const [news, setNews] = useState('Move a task to the next column to try it.');
  const [step, setStep] = useState(0); // position in SCRIPT; past the end when the visitor takes over

  function place(task, column, message) {
    animateUpdate(() => {
      setTasks((current) => current.map((item) => (item.id === task.id ? { ...item, column } : item)));
      setNews(message);
    });
  }

  useEffect(() => {
    if (!inView || step >= SCRIPT.length || prefersReducedMotion()) return undefined;
    const timer = setTimeout(() => {
      const [id, column] = SCRIPT[step];
      const task = START.find((item) => item.id === id);
      place(task, column, `Sara moved “${task.title}” to ${COLUMNS[column]}. Now you try.`);
      setStep(step + 1);
    }, 1400);
    return () => clearTimeout(timer);
  }, [inView, step]);

  function move(task) {
    const column = (task.column + 1) % COLUMNS.length;
    setStep(SCRIPT.length);
    place(task, column, `You moved “${task.title}” to ${COLUMNS[column]}. In a project, your team sees this at once.`);
  }

  return (
    <div ref={ref} className="sample" role="group" aria-label="Sample task board">
      <div className="sample-columns">
        {COLUMNS.map((name, column) => (
          <div key={name}>
            <h2>{name}</h2>
            <ul>
              {tasks.filter((task) => task.column === column).map((task) => (
                <li key={task.id} style={{ viewTransitionName: `sample-${task.id}` }}>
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
        <img src={planningPhoto} alt="" fetchPriority="high" />
        <header className="wrap">
          <Brand />
          <nav aria-label="Main">
            <a href="#features">Features</a>
            <a href="#roles">Roles</a>
            <a href="#start">How to start</a>
            <Link to="/login">Log in</Link>
          </nav>
        </header>
        <div className="wrap hero-body">
          <div className="hero-text">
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
          <div className="hero-cards" aria-hidden="true">
            <p><Bell size={20} /><span><strong>New task for you</strong>Abdi assigned you “Design homepage”</span></p>
            <p><Avatar name="Sara" /><span><strong>Sara</strong>The desktop version is ready.</span></p>
            <p><CircleCheckBig size={20} /><span><strong>Moved to Done</strong>Write page content</span></p>
          </div>
        </div>
      </div>

      <main>
        <section className="board-section">
          <Reveal className="wrap">
            <h2>A board that moves with your team</h2>
            <p>This is a small working sample. Nothing is saved.</p>
            <SampleBoard />
          </Reveal>
        </section>

        <div id="features">
          <Reveal as="section" className="wrap feature">
            <div>
              <h2>Talk next to the tasks</h2>
              <p>Every project has its own chat, beside the board. Questions and answers stay with the work, and anyone who joins later can read them.</p>
            </div>
            <div className="sample-chat" aria-hidden="true">
              <p><strong>Abdi</strong>Hi Sara, how is the homepage going?</p>
              <p className="own"><strong>Sara</strong>The desktop version is ready. I am working on mobile now.</p>
              <p><strong>Abdi</strong>Great, I will set up the hosting today.</p>
            </div>
          </Reveal>

          <Reveal as="section" className="wrap feature flip">
            <div>
              <h2>Know what is late, and what is next</h2>
              <p>Give each task a person, a priority and a due date. Your dashboard shows what is overdue, what is coming this week and how much the team has finished.</p>
            </div>
            <ul className="sample-due" aria-hidden="true">
              <li className="late"><span>Set up hosting</span>1 day late</li>
              <li><span>Design homepage</span>Due tomorrow</li>
              <li><span>Connect the app to the API</span>Due Mar 14</li>
            </ul>
          </Reveal>
        </div>

        <section id="roles" className="roles">
          <Reveal className="wrap">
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
          </Reveal>
        </section>

        <Reveal as="section" id="start" className="wrap start">
          <h2>Start in three steps</h2>
          <ol>
            <li><h3>Create a project</h3><p>Give it a name and a short description.</p></li>
            <li><h3>Add your team</h3><p>Enter the email each person signed up with. They are notified immediately.</p></li>
            <li><h3>Share out the tasks</h3><p>Assign each one, set a due date and watch the board move.</p></li>
          </ol>
        </Reveal>

        <section className="banner">
          <img src={teamworkPhoto} alt="" loading="lazy" />
          <Reveal className="wrap">
            <h2>Put your next project on the board</h2>
            <Link className="button sun" to="/signup">Create an account</Link>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
