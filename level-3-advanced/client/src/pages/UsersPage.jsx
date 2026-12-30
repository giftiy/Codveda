import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorMessage, Loading } from '../components/ui.jsx';
import { useApi } from '../useApi.js';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { data, error, loading, reload } = useApi('/users');
  const [actionError, setActionError] = useState(null);

  async function changeRole(id, role) {
    setActionError(null);
    try {
      await api(`/users/${id}/role`, { method: 'PATCH', body: { role } });
    } catch (failure) {
      setActionError(failure);
    }
    reload();
  }

  return (
    <>
      <h1>Users</h1>
      <ErrorMessage error={actionError} />
      <ErrorMessage error={error} onRetry={reload} />
      {loading && !data && <Loading>Loading users…</Loading>}
      {data && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>
              {data.data.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <select aria-label={`Role for ${user.name}`} value={user.role} disabled={user.id === currentUser.id} onChange={(event) => changeRole(user.id, event.target.value)}>
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
