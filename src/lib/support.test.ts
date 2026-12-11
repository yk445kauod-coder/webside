// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Db } from "./db/query";
import { normalizeReply, normalizeTicket, reportLink } from "./support";
import { addMessage, countOpen, createTicket, getTicket, listTickets, setStatus } from "./support-db";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

function mem(): Db {
  const sql = new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys = ON");
  sql.exec(readFileSync("db/schema.sql", "utf8"));
  return {
    async all(q, p = []) { return sql.prepare(q).all(...(p as never[])).map((r: object) => ({ ...r })); },
    async run(q, p = []) { return { changes: sql.prepare(q).all(...(p as never[])).length }; },
  };
}
const user = (db: Db, id: string, email: string) => db.run("INSERT INTO users (id,email,password_hash) VALUES (?,?,'x')", [id, email]);
const good = { kind: "ai", subject: "الذكاء بايظ", body: "الكتابة بالذكاء الاصطناعي مش بتشتغل", context: "pizza" } as const;

describe("support desk", () => {
  it("validates tickets and replies", () => {
    expect(normalizeTicket({ ...good, subject: "x" }).ok).toBe(false);
    expect(normalizeTicket({ ...good, body: "قصير" }).ok).toBe(false);
    const ok = normalizeTicket({ ...good, kind: "nope" });
    expect(ok.ok && ok.value.kind).toBe("question");
    expect(normalizeReply(" ").ok).toBe(false);
    expect(reportLink("ai", "عنوان", "ctx")).toBe("/dashboard/support?kind=ai&subject=%D8%B9%D9%86%D9%88%D8%A7%D9%86&ctx=ctx");
  });

  it("keeps tickets private to their owner, threads replies and moves status", async () => {
    const db = mem();
    await user(db, "a", "a@x.com");
    await user(db, "b", "b@x.com");
    const made = await createTicket(db, { id: "a", email: "a@x.com" }, good);
    if (!made.ok) throw new Error(made.error);
    expect((await listTickets(db, { userId: "b" }))).toHaveLength(0);
    expect(await getTicket(db, made.id, "b")).toBeNull();
    expect(await addMessage(db, made.id, "user", "b@x.com", "hello", "b")).toBe(false);
    expect(await countOpen(db)).toBe(1);

    expect(await addMessage(db, made.id, "team", "team@ws.com", "بنراجعها")).toBe(true);
    let t = await getTicket(db, made.id, "a");
    expect(t?.ticket.status).toBe("in_progress");
    expect(t?.messages.map((m) => m.author)).toEqual(["user", "team"]);

    await setStatus(db, made.id, "resolved");
    await addMessage(db, made.id, "user", "a@x.com", "لسه موجودة", "a");
    t = await getTicket(db, made.id, "a");
    expect(t?.ticket.status).toBe("open");
    expect((await listTickets(db, { status: "open" }))[0].messages).toBe(3);
  });

  it("throttles open tickets per user", async () => {
    const db = mem();
    await user(db, "a", "a@x.com");
    for (let i = 0; i < 5; i++) expect((await createTicket(db, { id: "a", email: "a@x.com" }, good)).ok).toBe(true);
    const r = await createTicket(db, { id: "a", email: "a@x.com" }, good);
    expect(r.ok).toBe(false);
  });
});
