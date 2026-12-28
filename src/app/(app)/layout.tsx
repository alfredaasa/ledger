import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth/session";
import { logout } from "../(auth)/actions";
import { NavLinks } from "./NavLinks";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <Link href="/" className="brand">
            <img src="/icon.svg" alt="" width={26} height={26} />
            Ledger
          </Link>
          <NavLinks />
          <form action={logout} className="header-user">
            <span className="muted">{user.name}</span>
            <button type="submit" className="btn btn-ghost">
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="container">{children}</main>
    </>
  );
}
