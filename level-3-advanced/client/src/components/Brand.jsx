import { Link } from 'react-router-dom';

export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/icon.svg" alt="" width="28" height="28" />
      TeamBoard
    </Link>
  );
}
