import { requireUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <>
      <h1>Hi, {user.name}</h1>
      <p className="muted">Your dashboard will appear here.</p>
    </>
  );
}
