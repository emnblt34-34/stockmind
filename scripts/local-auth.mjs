import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import {
  adminPool,
  createIdentity,
  provisioner,
  setDemoLogin,
} from "./lib/local-admin.mjs";

const action = process.argv[2];
const pool = await adminPool();
try {
  if (action === "Setup") {
    const sql = await readFile("supabase/local/phase4-identity.sql", "utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    const version = "local-phase4-identity-v1";
    const previous = await pool.query(
      "select sha256 from stockmind_local.migrations where version = $1",
      [version],
    );
    if (previous.rowCount) {
      assert.equal(
        previous.rows[0].sha256,
        hash,
        "Applied local identity migration changed.",
      );
      localConfig();
      console.log("Local identity schema already applied; config retained.");
    } else {
      const target = localTarget();
      let config;
      try {
        config = localConfig();
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        config = {
          origin: target.origin,
          secret: randomBytes(48).toString("base64url"),
          database: {
            host: "127.0.0.1",
            port: target.port,
            database: "stockmind_dev",
          },
          auth: {
            user: "stockmind_auth",
            password: randomBytes(32).toString("hex"),
          },
          app: {
            user: "stockmind_app",
            password: randomBytes(32).toString("hex"),
          },
        };
        await writeFile(target.configPath, JSON.stringify(config), {
          flag: "wx",
          mode: 0o600,
        });
      }
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query(sql);
        for (const role of [config.auth, config.app]) {
          assert.match(role.password, /^[a-f0-9]{64}$/);
          // Identifiers/passwords are generated and validated locally, never request data.
          await client.query(
            `alter role ${role.user} password '${role.password}'`,
          );
        }
        await client.query(
          "insert into stockmind_local.migrations(version, sha256) values ($1, $2)",
          [version, hash],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
      console.log(
        "Local identity schema and restricted runtime roles installed. No administrator account created.",
      );
    }
    const defaults = await readFile(
      "supabase/local/phase4-identity-defaults.sql",
      "utf8",
    );
    const defaultsHash = createHash("sha256").update(defaults).digest("hex");
    const defaultsVersion = "local-phase4-identity-v2";
    const applied = await pool.query(
      "select sha256 from stockmind_local.migrations where version = $1",
      [defaultsVersion],
    );
    if (applied.rowCount) {
      assert.equal(
        applied.rows[0].sha256,
        defaultsHash,
        "Applied identity defaults changed.",
      );
    } else {
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query(defaults);
        await client.query(
          "insert into stockmind_local.migrations(version, sha256) values ($1, $2)",
          [defaultsVersion, defaultsHash],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    }
  } else if (action === "Harden") {
    // After the migrations, because they create the functions.
    // Nobody but the owner may create temporary objects: a temporary type could
    // stand in for a built-in one inside the functions of the owner.
    await pool.query("revoke temporary on database stockmind_dev from public");
    // And if they could, these would still use the built-in types.
    for (const name of ["jwt", "uid"])
      await pool.query(
        `alter function auth.${name}() set search_path = pg_catalog, pg_temp`,
      );
  } else if (action === "CreateAdmin") {
    const email = process.env.STOCKMIND_NEW_ADMIN_EMAIL;
    const password = process.env.STOCKMIND_NEW_ADMIN_PASSWORD;
    delete process.env.STOCKMIND_NEW_ADMIN_EMAIL;
    delete process.env.STOCKMIND_NEW_ADMIN_PASSWORD;
    assert.ok(email && password, "Use the hidden-input PowerShell command.");
    const existing = await pool.query(
      "select 1 from public.allowed_users where is_active",
    );
    assert.equal(
      existing.rowCount,
      0,
      "An active administrator exists; no account was replaced.",
    );
    await createIdentity(provisioner(localConfig(), pool), pool, {
      email,
      password,
      allowed: true,
    });
    console.log(
      `Yerel yonetici olusturuldu. ${localTarget().origin}/giris adresini acin.`,
    );
  } else if (action === "DemoLogin") {
    await setDemoLogin(provisioner(localConfig(), pool), pool);
    console.log(
      `Deneme girisi hazir: admin / admin. ${localTarget().origin}/giris adresini acin.`,
    );
  } else if (action === "RevokeSessions") {
    const result = await pool.query("delete from stockmind_auth.session");
    console.log(`Revoked ${result.rowCount} local sessions.`);
  } else throw new Error("Unknown local auth action.");
} catch (error) {
  // No SQL, parameters, credentials or identity data in console output.
  console.error(
    "Local auth operation failed:",
    error.code ?? error.body?.code ?? error.name,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
