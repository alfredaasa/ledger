import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db/connection";
import { AddCategoryForm, CategoryRow } from "./CategoryForms";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const categories = listCategories(getDb(), user.id);

  const groups = [
    { title: "Expense categories", items: categories.filter((c) => c.kind === "expense") },
    { title: "Income categories", items: categories.filter((c) => c.kind === "income") },
  ];

  return (
    <>
      <div className="page-heading">
        <h1 className="page-title">Categories</h1>
      </div>

      <AddCategoryForm />

      <div className="category-groups">
        {groups.map((group) => (
          <section key={group.title} className="panel card">
            <h2 className="card-title">{group.title}</h2>
            {group.items.length === 0 ? (
              <p className="muted">None yet.</p>
            ) : (
              <ul className="category-list">
                {group.items.map((category) => (
                  <CategoryRow key={`${category.id}-${category.name}-${category.color}`} category={category} />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
