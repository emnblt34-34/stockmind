import "server-only";
import { Pool } from "pg";
import { localConfig } from "@/lib/local/config";

const state = globalThis as typeof globalThis & {
  stockmindPools?: { auth: Pool; app: Pool };
};

export function pools() {
  if (!state.stockmindPools) {
    const config = localConfig();
    const options = {
      ...config.database,
      max: 5,
      connectionTimeoutMillis: 3000,
      idleTimeoutMillis: 30000,
      statement_timeout: 5000,
    };
    const auth = new Pool({
      ...options,
      ...config.auth,
      options: "-c search_path=stockmind_auth",
    });
    const app = new Pool({ ...options, ...config.app });
    // Idle connection loss must not crash Next or disclose connection details.
    auth.on("error", () => console.error("Yerel oturum bağlantısı kesildi."));
    app.on("error", () => console.error("Yerel veri bağlantısı kesildi."));
    state.stockmindPools = { auth, app };
  }
  return state.stockmindPools;
}
