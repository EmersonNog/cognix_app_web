import { api } from "@/src/lib/api-client";
import { normalizeProfile } from "@/src/modules/profile/model/profile-normalizers";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function fetchPerformanceData(): Promise<ProfileScoreData> {
  return api.get<ApiRecord>("/users/profile").then(normalizeProfile);
}
