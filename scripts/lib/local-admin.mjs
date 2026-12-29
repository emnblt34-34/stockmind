import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { authOptions } from "../../src/lib/local/auth-options.ts";
import { localTarget } from "../../src/lib/local/config.ts";
import { DEMO_EMAIL, DEMO_NAME } from "../../src/lib/local/demo-login.ts";

export async function adminPool() {
  const password = process.env.STOCKMIND_DB_ADMIN_PASSWORD;
  assert.ok(
    password,
    "Run via scripts/local-auth.ps1; admin credentials never enter Next.",
  );
  delete process.env.STOCKMIND_DB_ADMIN_PASSWORD;
  const pool = new Pool({
    host: "127.0.0.1",
    port: localTarget().port,
    database: "stockmind_dev",
    user: "postgres",
    password,
    max: 2,
    options: "-c search_path=stockmind_auth",
    connectionTimeoutMillis: 3000,
  });
  const { rows } =
    await pool.query(`select current_setting('server_version') as version,
    (select project from stockmind_local.environment where id) as marker`);
  assert.equal(rows[0].version, "17.12");
  assert.equal(rows[0].marker, "stockmind-local-phase3");
  return pool;
}

// Only this offline trusted process enables sign-up; no web endpoint exposes it.
export function provisioner(config, pool) {
  const options = authOptions(config, pool);
  return betterAuth({
    ...options,
    logger: {
      level: "error",
      log(_level, _message, ...args) {
        for (const error of args) {
          if (error && typeof error === "object" && "code" in error) {
            console.error(
              "Provisioning DB error:",
              error.code,
              error.table ?? "",
              error.column ?? "",
            );
          }
        }
      },
    },
    emailAndPassword: {
      ...options.emailAndPassword,
      disableSignUp: false,
      autoSignIn: false,
    },
  });
}

/**
 * Gives the one administrator the public demo name and password (admin/admin).
 * An existing account keeps its id, so everything it recorded stays its own.
 */
export async function setDemoLogin(auth, pool) {
  const active = await pool.query(
    "select user_id from public.allowed_users where is_active",
  );
  const id =
    active.rows[0]?.user_id ??
    (await createIdentity(auth, pool, {
      email: DEMO_EMAIL,
      password: randomBytes(32).toString("base64url"),
      allowed: true,
    }));
  const hash = await (await auth.$context).password.hash(DEMO_NAME);
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(
      'update stockmind_auth."user" set email = $2, "updatedAt" = now() where id = $1',
      [id, DEMO_EMAIL],
    );
    await client.query("update auth.users set email = $2 where id = $1", [
      id,
      DEMO_EMAIL,
    ]);
    const changed = await client.query(
      `update stockmind_auth.account set password = $2, "updatedAt" = now()
       where "userId" = $1 and "providerId" = 'credential'`,
      [id, hash],
    );
    assert.equal(changed.rowCount, 1, "The account has no password.");
    await client.query(
      'delete from stockmind_auth.session where "userId" = $1',
      [id],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  return id;
}

export async function createIdentity(auth, pool, { email, password, allowed }) {
  const existing = await pool.query(
    'select 1 from stockmind_auth."user" where email = $1',
    [email.trim().toLowerCase()],
  );
  assert.equal(
    existing.rowCount,
    0,
    "An identity with this email already exists.",
  );
  const result = await auth.api.signUpEmail({
    body: { email, password, name: "Yerel yönetici" },
  });
  const id = result.user.id;
  // Providers can return a synthetic response for duplicate registrations.
  // Only a real persisted identity may acquire the business FK or permission.
  const persisted = await pool.query(
    'select 1 from stockmind_auth."user" where id = $1 and email = $2',
    [id, email.trim().toLowerCase()],
  );
  assert.equal(
    persisted.rowCount,
    1,
    "Provider did not persist a new identity.",
  );
  try {
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(
        "insert into auth.users(id, aud, role, email) values ($1, 'authenticated', 'authenticated', $2)",
        [id, email.trim().toLowerCase()],
      );
      if (allowed) {
        await client.query("lock table public.allowed_users in exclusive mode");
        await client.query(
          "insert into public.allowed_users(user_id, is_active) values ($1, true)",
          [id],
        );
      }
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    await pool.query('delete from stockmind_auth."user" where id = $1', [id]);
    throw error;
  }
  return id;
}
