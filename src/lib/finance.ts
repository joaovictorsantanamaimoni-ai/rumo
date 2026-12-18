import "server-only";
import { sql } from "./db";
import { DEFAULT_CATEGORIES, MAX_EXPORT_ROWS } from "./constants";
import { lastNYearMonths, monthBounds } from "./dates";
import { computeTotals } from "./money";
import {
  aggregateByCategory,
  aggregateByMonth,
  aggregateByPaymentMethod,
  type AggregateRow,
} from "./aggregations";
import {
  CATEGORY_BY_ID_SQL,
  GOAL_BY_ID_SQL,
  TRANSACTION_BY_ID_SQL,
} from "./scope";
import type { PaymentMethod, TransactionType } from "./constants";
import type { z } from "zod";
import type { transactionQuerySchema } from "./validation";

export type Category = {
  id: string;
  name: string;
  kind: "income" | "expense" | "both";
  color: string;
};

export type Transaction = {
  id: string;
  description: string;
  amountCents: number;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  categoryId: string;
  occurredOn: string;
  notes: string | null;
  categoryName: string;
  categoryColor: string;
};

export type Goal = {
  id: string;
  name: string;
  targetCents: number;
  currentCents: number;
  deadline: string | null;
};

type TxRow = {
  id: string;
  description: string;
  amount_cents: number;
  type: TransactionType;
  payment_method: PaymentMethod;
  category_id: string;
  occurred_on: string;
  notes: string | null;
  category_name: string;
  category_color: string;
};

function mapTx(row: TxRow): Transaction {
  return {
    id: row.id,
    description: row.description,
    amountCents: Number(row.amount_cents),
    type: row.type,
    paymentMethod: row.payment_method,
    categoryId: row.category_id,
    occurredOn: row.occurred_on,
    notes: row.notes,
    categoryName: row.category_name,
    categoryColor: row.category_color,
  };
}

export async function seedDefaultCategories(
  userId: string,
  query: typeof sql = sql,
): Promise<void> {
  for (const category of DEFAULT_CATEGORIES) {
    await query(
      `insert into categories (id, user_id, name, kind, color)
       values ($1, $2, $3, $4, $5)`,
      [crypto.randomUUID(), userId, category.name, category.kind, category.color],
    );
  }
}

export async function listCategories(userId: string): Promise<Category[]> {
  return sql<Category>(
    `select id, name, kind, color from categories
     where user_id = $1
     order by name asc`,
    [userId],
  );
}

export async function getCategory(userId: string, id: string): Promise<Category | null> {
  const rows = await sql<Category>(CATEGORY_BY_ID_SQL, [id, userId]);
  return rows[0] ?? null;
}

type QueryInput = z.infer<typeof transactionQuerySchema>;

function buildFilters(userId: string, query: QueryInput) {
  const clauses = ["t.user_id = $1"];
  const params: unknown[] = [userId];

  if (query.q) {
    params.push(`%${query.q}%`);
    clauses.push(`(t.description ilike $${params.length} or coalesce(t.notes, '') ilike $${params.length})`);
  }
  if (query.type) {
    params.push(query.type);
    clauses.push(`t.type = $${params.length}`);
  }
  if (query.paymentMethod) {
    params.push(query.paymentMethod);
    clauses.push(`t.payment_method = $${params.length}`);
  }
  if (query.categoryId) {
    params.push(query.categoryId);
    clauses.push(`t.category_id = $${params.length}`);
  }
  if (query.start) {
    params.push(query.start);
    clauses.push(`t.occurred_on >= $${params.length}::date`);
  }
  if (query.end) {
    params.push(query.end);
    clauses.push(`t.occurred_on <= $${params.length}::date`);
  }

  const order =
    query.sort === "date_asc"
      ? "t.occurred_on asc, t.created_at asc"
      : query.sort === "amount_desc"
        ? "t.amount_cents desc, t.occurred_on desc"
        : query.sort === "amount_asc"
          ? "t.amount_cents asc, t.occurred_on desc"
          : query.sort === "description_asc"
            ? "t.description asc, t.occurred_on desc"
            : "t.occurred_on desc, t.created_at desc";

  return { where: clauses.join(" and "), params, order };
}

const TX_SELECT = `
  t.id,
  t.description,
  t.amount_cents,
  t.type,
  t.payment_method,
  t.category_id,
  to_char(t.occurred_on, 'YYYY-MM-DD') as occurred_on,
  t.notes,
  c.name as category_name,
  c.color as category_color
`;

export async function listTransactions(userId: string, query: QueryInput) {
  const { where, params, order } = buildFilters(userId, query);
  const countRows = await sql<{ count: string | number }>(
    `select count(*)::int as count
     from transactions t
     where ${where}`,
    params,
  );
  const total = Number(countRows[0]?.count ?? 0);

  const totalsRows = await sql<{ type: TransactionType; amount_cents: number }>(
    `select t.type, t.amount_cents
     from transactions t
     where ${where}`,
    params,
  );
  const totals = computeTotals(
    totalsRows.map((row) => ({
      type: row.type,
      amountCents: Number(row.amount_cents),
    })),
  );

  const offset = (query.page - 1) * query.pageSize;
  const pageParams = [...params, query.pageSize, offset];
  const rows = await sql<TxRow>(
    `select ${TX_SELECT}
     from transactions t
     join categories c on c.id = t.category_id and c.user_id = t.user_id
     where ${where}
     order by ${order}
     limit $${pageParams.length - 1} offset $${pageParams.length}`,
    pageParams,
  );

  return {
    items: rows.map(mapTx),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totals,
  };
}

export async function listTransactionsForExport(userId: string, query: QueryInput) {
  const { where, params, order } = buildFilters(userId, query);
  const limited = [...params, MAX_EXPORT_ROWS];
  const rows = await sql<TxRow>(
    `select ${TX_SELECT}
     from transactions t
     join categories c on c.id = t.category_id and c.user_id = t.user_id
     where ${where}
     order by ${order}
     limit $${limited.length}`,
    limited,
  );
  return rows.map(mapTx);
}

export async function getTransaction(userId: string, id: string) {
  const rows = await sql<TxRow>(TRANSACTION_BY_ID_SQL, [id, userId]);
  return rows[0] ? mapTx(rows[0]) : null;
}

export async function getDashboard(
  userId: string,
  start?: string,
  end?: string,
) {
  const params: unknown[] = [userId];
  const clauses = ["t.user_id = $1"];
  if (start) {
    params.push(start);
    clauses.push(`t.occurred_on >= $${params.length}::date`);
  }
  if (end) {
    params.push(end);
    clauses.push(`t.occurred_on <= $${params.length}::date`);
  }
  const where = clauses.join(" and ");
  const periodRows = await sql<TxRow>(
    `select ${TX_SELECT}
     from transactions t
     join categories c on c.id = t.category_id and c.user_id = t.user_id
     where ${where}`,
    params,
  );
  const period = periodRows.map(mapTx);
  const totals = computeTotals(period);

  const months = lastNYearMonths(12);
  const rangeStart = monthBounds(months[0]).start;
  const chartRows = await sql<TxRow>(
    `select ${TX_SELECT}
     from transactions t
     join categories c on c.id = t.category_id and c.user_id = t.user_id
     where t.user_id = $1 and t.occurred_on >= $2::date`,
    [userId, rangeStart],
  );
  const aggregateRows: AggregateRow[] = chartRows.map((row) => ({
    type: row.type,
    amountCents: Number(row.amount_cents),
    occurredOn: row.occurred_on,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    paymentMethod: row.payment_method,
  }));
  const periodAggregate: AggregateRow[] = period.map((row) => ({
    type: row.type,
    amountCents: row.amountCents,
    occurredOn: row.occurredOn,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categoryColor: row.categoryColor,
    paymentMethod: row.paymentMethod,
  }));

  return {
    totals,
    monthly: aggregateByMonth(aggregateRows, months),
    byCategory: aggregateByCategory(periodAggregate),
    byPaymentMethod: aggregateByPaymentMethod(periodAggregate),
  };
}

export async function listBudgets(userId: string, yearMonth: string) {
  const { start, end } = monthBounds(yearMonth);
  return sql<{
    id: string;
    category_id: string;
    category_name: string;
    category_color: string;
    limit_cents: number;
    spent_cents: number;
  }>(
    `select
       b.id,
       b.category_id,
       c.name as category_name,
       c.color as category_color,
       b.limit_cents,
       coalesce((
         select sum(t.amount_cents)
         from transactions t
         where t.user_id = b.user_id
           and t.category_id = b.category_id
           and t.type = 'expense'
           and t.occurred_on >= $3::date
           and t.occurred_on <= $4::date
       ), 0)::int as spent_cents
     from budgets b
     join categories c on c.id = b.category_id and c.user_id = b.user_id
     where b.user_id = $1 and b.year_month = $2
     order by c.name asc`,
    [userId, yearMonth, start, end],
  );
}

export async function listGoals(userId: string): Promise<Goal[]> {
  const rows = await sql<{
    id: string;
    name: string;
    target_cents: number;
    current_cents: number;
    deadline: string | null;
  }>(
    `select id, name, target_cents, current_cents, to_char(deadline, 'YYYY-MM-DD') as deadline
     from goals
     where user_id = $1
     order by created_at desc`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    targetCents: Number(row.target_cents),
    currentCents: Number(row.current_cents),
    deadline: row.deadline,
  }));
}

export async function getGoal(userId: string, id: string) {
  const rows = await sql<{
    id: string;
    name: string;
    target_cents: number;
    current_cents: number;
    deadline: string | null;
  }>(GOAL_BY_ID_SQL, [id, userId]);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    targetCents: Number(row.target_cents),
    currentCents: Number(row.current_cents),
    deadline: row.deadline,
  };
}
