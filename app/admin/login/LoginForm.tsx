"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export default function LoginForm({ next, configured }: { next: string; configured: boolean }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action}>
      <div>
        <h1>Portfolio admin</h1>
        <p className="adm-muted" style={{ marginTop: 4 }}>Sign in to manage your site.</p>
      </div>
      {!configured && (
        <p className="adm-note warn">
          Set <code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code> and <code>ADMIN_SESSION_SECRET</code> (32+ characters) in <code>.env</code>, then restart the server.
        </p>
      )}
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      <input type="hidden" name="next" value={next} />
      <div className="adm-field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus defaultValue={state?.email ?? ""} key={state?.email} />
      </div>
      <div className="adm-field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="adm-btn primary" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
