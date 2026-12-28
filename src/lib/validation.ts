import { z } from "zod";
import { parseAmount } from "./money";
import type { TransactionInput } from "./transactions";

export const kindSchema = z.enum(["income", "expense"]);

export const transactionFormSchema = z
  .object({
    kind: kindSchema,
    amount: z.string().trim().min(1, "Amount is required"),
    description: z.string().trim().max(200, "Description is too long").default(""),
    occurredOn: z.iso.date("Enter a valid date"),
    categoryId: z.string().trim().default(""),
  })
  .transform((value, ctx): TransactionInput => {
    const amountCents = parseAmount(value.amount);
    if (amountCents === null) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Enter a positive amount, e.g. 12.50",
      });
      return z.NEVER;
    }
    return {
      kind: value.kind,
      amountCents,
      description: value.description,
      occurredOn: value.occurredOn,
      categoryId: value.categoryId || null,
    };
  });

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  kind: kindSchema,
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Pick a valid color"),
});

/** First error message per field, for showing next to form inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}
