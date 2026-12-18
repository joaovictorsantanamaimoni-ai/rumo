import { z } from "zod";
import {
  CATEGORY_KINDS,
  MAX_PAGE_SIZE,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
} from "./constants";
import { isIsoDate } from "./dates";
import { reaisToCents } from "./money";

const uuid = z.uuid();
const isoDate = z
  .string()
  .trim()
  .refine(isIsoDate, "Data inválida");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(80),
  email: z.email("E-mail inválido").max(160).transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres")
    .max(72, "A senha deve ter no máximo 72 caracteres")
    .regex(/[A-Za-z]/, "A senha deve conter uma letra")
    .regex(/[0-9]/, "A senha deve conter um número"),
});

export const loginSchema = z.object({
  email: z.email("E-mail inválido").max(160).transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Informe a senha").max(72),
});

const amountReais = z
  .number()
  .finite()
  .gt(0, "O valor deve ser maior que zero")
  .max(99_999_999.99, "Valor acima do limite");

export const transactionWriteSchema = z
  .object({
    description: z.string().trim().min(1, "Informe a descrição").max(120),
    amount: amountReais,
    type: z.enum(TRANSACTION_TYPES),
    paymentMethod: z.enum(PAYMENT_METHODS),
    categoryId: uuid,
    occurredOn: isoDate,
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

export const transactionUpdateSchema = transactionWriteSchema;

export const transactionQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  type: z.enum(TRANSACTION_TYPES).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  categoryId: uuid.optional(),
  start: isoDate.optional(),
  end: isoDate.optional(),
  sort: z
    .enum(["date_desc", "date_asc", "amount_desc", "amount_asc", "description_asc"])
    .optional()
    .default("date_desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional().default(10),
});

export const categoryWriteSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(40),
    kind: z.enum(CATEGORY_KINDS),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida"),
  })
  .strict();

export const budgetWriteSchema = z
  .object({
    categoryId: uuid,
    yearMonth: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido"),
    limit: amountReais,
  })
  .strict();

export const goalWriteSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome da meta").max(80),
    target: amountReais,
    current: z.number().finite().min(0).max(99_999_999.99).optional().default(0),
    deadline: isoDate.optional().nullable(),
  })
  .strict();

export const dashboardQuerySchema = z.object({
  start: isoDate.optional(),
  end: isoDate.optional(),
});

export function amountToCents(amount: number): number {
  return reaisToCents(amount);
}

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Dados inválidos";
}
