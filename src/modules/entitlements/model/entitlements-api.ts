import { api } from "@/src/lib/api-client";
import type { EntitlementStatus } from "@/src/modules/entitlements/model/entitlements-types";

export function fetchEntitlements() {
  return api.get<EntitlementStatus>("/entitlements/current");
}

export function startTrial() {
  return api.post<EntitlementStatus>("/entitlements/trial/start");
}
