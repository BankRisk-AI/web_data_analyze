import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../api/client";
import type { AuditRow, ManagedUser } from "../api/types";
import { ErrorBox } from "../components/Common";

export function AdminUsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]); const [error, setError] = useState<unknown>(null);
  const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [role, setRole] = useState("user");
  const load = () => api.adminUsers().then(setUsers).catch(setError);
  useEffect(() => { void load(); }, []);
  const create = async (event: FormEvent) => { event.preventDefault(); try { await api.createUser({ username, password, role }); setUsername(""); setPassword(""); await load(); } catch (e) { setError(e); } };
  const change = async (user: ManagedUser, changeSet: { role?: string; is_active?: boolean }) => { try { await api.updateUser(user.user_id, changeSet); await load(); } catch (e) { setError(e); } };
  const reset = async (user: ManagedUser) => { const next = window.prompt(`New password for ${user.username}`); if (!next) return; try { await api.resetPassword(user.user_id, { new_password: next }); } catch (e) { setError(e); } };
  return <div><h1>Users</h1><ErrorBox error={error} /><section><h2>Create user</h2><form className="row gap" onSubmit={create}><label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label><label>Role<select value={role} onChange={(e) => setRole(e.target.value)}><option value="user">User</option><option value="admin">Admin</option></select></label><button className="primary">Create</button></form></section><section><h2>Managed users</h2><div className="table-wrap"><table><thead><tr><th>Username</th><th>Role</th><th>State</th><th>Actions</th></tr></thead><tbody>{users.map((user) => <tr key={user.user_id}><td>{user.username}</td><td><select aria-label={`Role for ${user.username}`} value={user.role} onChange={(e) => void change(user, { role: e.target.value })}><option value="user">user</option><option value="admin">admin</option></select></td><td>{user.locked ? "locked" : user.is_active ? "active" : "disabled"}</td><td className="row gap"><button onClick={() => void change(user, { is_active: !user.is_active })}>{user.is_active ? "Disable" : "Enable"}</button><button onClick={() => void reset(user)}>Reset password</button></td></tr>)}</tbody></table></div></section></div>;
}
export function AdminAuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]); const [offset, setOffset] = useState(0); const [error, setError] = useState<unknown>(null); const limit = 50;
  useEffect(() => { void api.audit({ limit, offset }).then(setRows).catch(setError); }, [offset]);
  return <div><h1>Audit log</h1><ErrorBox error={error} /><section><div className="table-wrap"><table><thead><tr><th>At</th><th>Action</th><th>Entity</th><th>Outcome</th><th>Request</th></tr></thead><tbody>{rows.map((row) => <tr key={row.audit_id}><td>{row.at}</td><td>{row.action}</td><td>{row.entity ?? "—"} {row.entity_id ?? ""}</td><td>{row.outcome}</td><td>{row.request_id ?? "—"}</td></tr>)}</tbody></table></div><div className="row gap"><button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>Previous</button><button disabled={rows.length < limit} onClick={() => setOffset(offset + limit)}>Next</button></div></section></div>;
}
export function AdminMlPage() {
  const [models, setModels] = useState<Record<string, unknown>[]>([]); const [error, setError] = useState<unknown>(null);
  const load = () => api.mlModels({ page: 1, page_size: 50 }).then((value) => setModels(value.rows as Record<string, unknown>[])).catch(setError);
  useEffect(() => { void load(); }, []);
  const modelName = (model: Record<string, unknown>) => String(model.name ?? model.model_name ?? "");
  const modelId = (model: Record<string, unknown>) => Number(model.model_id ?? model.id);
  const remove = async (model: Record<string, unknown>) => { const name = modelName(model); if (window.prompt(`Type the exact model name to delete: ${name}`) !== name) return; try { await api.deleteMlModel(modelId(model), name); await load(); } catch (e) { setError(e); } };
  const promote = async (model: Record<string, unknown>) => { if (!window.confirm(`Promote ${modelName(model)} to champion?`)) return; try { await api.promoteMlModel(modelId(model)); await load(); } catch (e) { setError(e); } };
  return <div><h1>ML administration</h1><ErrorBox error={error} />{error instanceof ApiError && error.problem.code === "training-in-progress" && <div className="warning">Training is already in progress.</div>}<section><h2>Models</h2><div className="table-wrap"><table><thead><tr><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{models.map((model, index) => { const champion = Boolean(model.champion ?? model.is_champion); const protectedModel = Boolean(model.protected ?? model.is_protected); return <tr key={modelId(model) || index}><td>{modelName(model)}</td><td>{String(model.status ?? "—")}</td><td>{!champion && !protectedModel && <><button onClick={() => promote(model)}>Promote</button> <button onClick={() => remove(model)}>Delete</button></>}</td></tr>; })}</tbody></table></div></section></div>;
}
