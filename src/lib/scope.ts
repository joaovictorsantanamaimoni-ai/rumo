export const TRANSACTION_BY_ID_SQL = `
  select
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
  from transactions t
  join categories c on c.id = t.category_id and c.user_id = t.user_id
  where t.id = $1 and t.user_id = $2
`;

export const TRANSACTION_UPDATE_SQL = `
  update transactions
  set
    description = $3,
    amount_cents = $4,
    type = $5,
    payment_method = $6,
    category_id = $7,
    occurred_on = $8,
    notes = $9,
    updated_at = now()
  where id = $1 and user_id = $2
  returning id
`;

export const TRANSACTION_DELETE_SQL = `
  delete from transactions
  where id = $1 and user_id = $2
  returning id
`;

export const CATEGORY_BY_ID_SQL = `
  select id, name, kind, color
  from categories
  where id = $1 and user_id = $2
`;

export const CATEGORY_UPDATE_SQL = `
  update categories
  set name = $3, kind = $4, color = $5
  where id = $1 and user_id = $2
  returning id
`;

export const CATEGORY_DELETE_SQL = `
  delete from categories
  where id = $1 and user_id = $2
  returning id
`;

export const GOAL_BY_ID_SQL = `
  select
    id,
    name,
    target_cents,
    current_cents,
    to_char(deadline, 'YYYY-MM-DD') as deadline
  from goals
  where id = $1 and user_id = $2
`;

export const GOAL_UPDATE_SQL = `
  update goals
  set
    name = $3,
    target_cents = $4,
    current_cents = $5,
    deadline = $6,
    updated_at = now()
  where id = $1 and user_id = $2
  returning id
`;

export const GOAL_DELETE_SQL = `
  delete from goals
  where id = $1 and user_id = $2
  returning id
`;

export function scopedIdParams(id: string, userId: string): [string, string] {
  if (!id || !userId) {
    throw new Error("Escopo inválido");
  }
  return [id, userId];
}

export function sqlIsUserScoped(sqlText: string): boolean {
  const normalized = sqlText.toLowerCase().replace(/\s+/g, " ");
  return (
    normalized.includes("user_id = $2") ||
    normalized.includes("t.user_id = $2") ||
    normalized.includes("user_id = $1")
  );
}
