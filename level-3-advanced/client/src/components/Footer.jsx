import { Link } from 'react-router-dom';
import { Brand } from './Brand.jsx';

const REPOSITORY = 'https://github.com/giftiy/Codveda';

const columns = [
  ['Product', [['#features', 'Features'], ['#roles', 'Roles and access'], ['#start', 'How to start']]],
  ['Account', [['/login', 'Log in'], ['/signup', 'Create an account']]],
  ['Project', [
    [REPOSITORY, 'Source code'],
    [`${REPOSITORY}/tree/main/level-3-advanced#readme`, 'Documentation'],
    [`${REPOSITORY}/issues`, 'Report a problem'],
    ['https://www.codveda.com', 'Codveda Technologies'],
  ]],
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <Brand />
            <p>Projects, tasks and team chat on one live board.</p>
          </div>
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([to, label]) => (
                  <li key={to}>{to.startsWith('/') ? <Link to={to}>{label}</Link> : <a href={to}>{label}</a>}</li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} TeamBoard. Built for the Codveda full-stack internship.</p>
          <p>Photos from <a href="https://unsplash.com">Unsplash</a></p>
        </div>
      </div>
    </footer>
  );
}
