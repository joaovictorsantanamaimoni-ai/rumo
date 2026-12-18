import { describe, expect, it } from "vitest";
import {
  CATEGORY_BY_ID_SQL,
  CATEGORY_DELETE_SQL,
  CATEGORY_UPDATE_SQL,
  GOAL_BY_ID_SQL,
  GOAL_DELETE_SQL,
  GOAL_UPDATE_SQL,
  TRANSACTION_BY_ID_SQL,
  TRANSACTION_DELETE_SQL,
  TRANSACTION_UPDATE_SQL,
  scopedIdParams,
  sqlIsUserScoped,
} from "../src/lib/scope";

describe("authorization and scoping", () => {
  const statements = [
    TRANSACTION_BY_ID_SQL,
    TRANSACTION_UPDATE_SQL,
    TRANSACTION_DELETE_SQL,
    CATEGORY_BY_ID_SQL,
    CATEGORY_UPDATE_SQL,
    CATEGORY_DELETE_SQL,
    GOAL_BY_ID_SQL,
    GOAL_UPDATE_SQL,
    GOAL_DELETE_SQL,
  ];

  it("scopes every get/update/delete by id and userId", () => {
    for (const statement of statements) {
      expect(sqlIsUserScoped(statement)).toBe(true);
      expect(statement.toLowerCase()).toContain("id = $1");
    }
  });

  it("never interpolates identifiers and requires both keys", () => {
    expect(scopedIdParams("abc", "user-1")).toEqual(["abc", "user-1"]);
    expect(() => scopedIdParams("", "user-1")).toThrow();
    expect(() => scopedIdParams("abc", "")).toThrow();
  });
});
