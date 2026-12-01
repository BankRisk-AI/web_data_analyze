import { FormEvent, useEffect, useState } from "react";
import { useLoad } from "../hooks/useAsync";
import { api } from "../api/client";
import type { AuditRow, ManagedUser, UserChange } from "../api/types";
import { AdminOnly } from "../auth/AuthProvider";
import { ErrorBox } from "../components/Common";
import { useConfirm } from "../components/ConfirmDialog";

const POLICY = "Password: at least 12 characters (at most 128), not equal "
  + "to the username, not a common password.";

const stateOf = (u: ManagedUser) =>
  u.locked ? "locked" : u.is_active ? "active" : "disabled";

export function AdminUsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const { ask, dialog } = useConfirm();
  const load = () => api.adminUsers().then(setUsers).catch(setError);
  useEffect(() => { void load(); }, []);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.createUser({ username, password, role });
      setUsername(""); setPassword(""); await load();
    } catch (e) { setError(e); }
  };
  const change = async (u: ManagedUser, set: UserChange) => {
    try { await api.updateUser(u.user_id, set); await load(); }
    catch (e) { setError(e); }
  };
  const reset = async (u: ManagedUser) => {
    const next = await ask({ title: `Reset password of ${u.username}`,
      message: "Choose a new password. The user's sessions end.",
      field: { label: "New password", type: "password", minLength: 12,
        hint: POLICY }, confirmLabel: "Reset password" });
    if (!next) return;
    try { await api.resetPassword(u.user_id, { new_password: next }); }
    catch (e) { setError(e); }
  };
  return (
    <div>
      <h1>Users</h1>
      <ErrorBox error={error} />
      <AdminOnly>
        <section><h2>Create user</h2>
          <form className="row gap" onSubmit={create}>
            <label>Username
              <input value={username} required minLength={3} maxLength={64}
                onChange={(e) => setUsername(e.target.value)} /></label>
            <label>Password
              <input type="password" value={password} required minLength={12}
                maxLength={128} aria-describedby="password-policy"
                onChange={(e) => setPassword(e.target.value)} /></label>
            <label>Role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="user">User</option>
                <option value="admin">Admin</option></select></label>
            <button className="primary">Create</button>
          </form>
          <p id="password-policy" className="muted">{POLICY}</p>
        </section>
      </AdminOnly>
      <section><h2>Managed users</h2>
        <div className="table-wrap"><table aria-label="Users">
          <thead><tr><th>Username</th><th>Role</th><th>State</th>
            <th>Actions</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.user_id}><td>{u.username}</td>
              <td>{u.role}</td>
              <td>{stateOf(u)}</td>
              <td className="row gap"><AdminOnly>
                <select aria-label={`Role for ${u.username}`} value={u.role}
                  onChange={(e) => void change(u, { role: e.target.value })}>
                  <option value="user">user</option>
                  <option value="admin">admin</option></select>
                <button onClick={() =>
                  void change(u, { is_active: !u.is_active })}>
                  {u.is_active ? "Disable" : "Enable"}</button>
                <button onClick={() => void reset(u)}>Reset password</button>
              </AdminOnly></td></tr>))}
          </tbody></table></div>
      </section>
      {dialog}
    </div>
  );
}
export function AdminAuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]); const [offset, setOffset] = useState(0); const [error, setError] = useState<unknown>(null); const limit = 50;
  useLoad(() => api.audit({ limit, offset }), setRows, setError, [offset]);
  return <div><h1>Audit log</h1><ErrorBox error={error} /><section><div className="table-wrap"><table aria-label="Audit log"><thead><tr><th>At</th><th>Action</th><th>Entity</th><th>Outcome</th><th>Request</th></tr></thead><tbody>{rows.map((row) => <tr key={row.audit_id}><td>{row.at}</td><td>{row.action}</td><td>{row.entity ?? "—"} {row.entity_id ?? ""}</td><td>{row.outcome}</td><td>{row.request_id ?? "—"}</td></tr>)}</tbody></table></div><div className="row gap"><button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>Previous</button><button disabled={rows.length < limit} onClick={() => setOffset(offset + limit)}>Next</button></div></section></div>;
}
