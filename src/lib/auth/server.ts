import "server-only";
import { betterAuth } from "better-auth";
import { pools } from "@/lib/db/pools";
import { authOptions } from "@/lib/local/auth-options";
import { localConfig } from "@/lib/local/config";

export function getAuth() {
  return betterAuth(authOptions(localConfig(), pools().auth));
}
