"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type AuthFormState, login, register } from "./actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    isRegister ? register : login,
    {},
  );

  return (
    <form action={formAction} className="auth-card">
      <div>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {isRegister ? "Take control of your spending." : "Log in to your ledger."}
        </p>
      </div>

      {isRegister && (
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" className="input" required autoComplete="name" />
        </div>
      )}

      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          required
          minLength={isRegister ? 8 : undefined}
          autoComplete={isRegister ? "new-password" : "current-password"}
        />
      </div>

      {state.error && (
        <p className="error-text" role="alert">
          {state.error}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Please wait…" : isRegister ? "Create account" : "Log in"}
      </button>

      <p className="muted auth-switch">
        {isRegister ? (
          <>
            Already have an account? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            New to Ledger? <Link href="/register">Create an account</Link>
          </>
        )}
      </p>
    </form>
  );
}
