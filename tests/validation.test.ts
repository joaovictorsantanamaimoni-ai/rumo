import { describe, expect, it } from "vitest";
import {
  loginSchema,
  registerSchema,
  transactionUpdateSchema,
  transactionWriteSchema,
} from "../src/lib/validation";

const validTx = {
  description: "Mercado",
  amount: 42.5,
  type: "expense" as const,
  paymentMethod: "pix" as const,
  categoryId: "550e8400-e29b-41d4-a716-446655440000",
  occurredOn: "2026-12-18",
  notes: "feira",
};

describe("validation schemas", () => {
  it("accepts a strong registration payload", () => {
    const parsed = registerSchema.safeParse({
      name: "Ana Souza",
      email: "Ana@Exemplo.com",
      password: "senha123",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe("ana@exemplo.com");
  });

  it("rejects weak passwords and invalid emails", () => {
    expect(
      registerSchema.safeParse({
        name: "Ana",
        email: "nao-e-email",
        password: "senha123",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Ana",
        email: "ana@exemplo.com",
        password: "abcdefgh",
      }).success,
    ).toBe(false);
  });

  it("requires a password on login", () => {
    expect(loginSchema.safeParse({ email: "ana@exemplo.com", password: "" }).success).toBe(false);
  });

  it("rejects non-positive amounts and unknown enums", () => {
    expect(transactionWriteSchema.safeParse({ ...validTx, amount: 0 }).success).toBe(false);
    expect(transactionWriteSchema.safeParse({ ...validTx, amount: -10 }).success).toBe(false);
    expect(transactionWriteSchema.safeParse({ ...validTx, type: "entrada" }).success).toBe(false);
    expect(
      transactionWriteSchema.safeParse({ ...validTx, paymentMethod: "cheque" }).success,
    ).toBe(false);
  });

  it("rejects mass-assignment fields on updates", () => {
    const parsed = transactionUpdateSchema.safeParse({
      ...validTx,
      userId: "attacker",
      id: "other",
    });
    expect(parsed.success).toBe(false);
  });
});
