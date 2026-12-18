export const SESSION_COOKIE = "rumo_session";
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
export const BCRYPT_ROUNDS = 12;
export const MAX_EXPORT_ROWS = 10_000;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const TRANSACTION_TYPES = ["income", "expense"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const PAYMENT_METHODS = [
  "pix",
  "credit_card",
  "debit_card",
  "cash",
  "transfer",
  "boleto",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CATEGORY_KINDS = ["income", "expense", "both"] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export const TYPE_LABELS: Record<TransactionType, string> = {
  income: "Entrada",
  expense: "Saída",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  cash: "Dinheiro",
  transfer: "Transferência",
  boleto: "Boleto",
};

export const DEFAULT_CATEGORIES: Array<{
  name: string;
  kind: CategoryKind;
  color: string;
}> = [
  { name: "Alimentação", kind: "expense", color: "#c2410c" },
  { name: "Moradia", kind: "expense", color: "#1d4ed8" },
  { name: "Transporte", kind: "expense", color: "#0f766e" },
  { name: "Saúde", kind: "expense", color: "#be123c" },
  { name: "Lazer", kind: "expense", color: "#7c3aed" },
  { name: "Educação", kind: "expense", color: "#0369a1" },
  { name: "Salário", kind: "income", color: "#15803d" },
  { name: "Freelance", kind: "income", color: "#0f766e" },
  { name: "Investimentos", kind: "both", color: "#a16207" },
  { name: "Outros", kind: "both", color: "#57534e" },
];

export const APP_PATHS = ["/painel", "/lancamentos", "/categorias", "/metas"] as const;
