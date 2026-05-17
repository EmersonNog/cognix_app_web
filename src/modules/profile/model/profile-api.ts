import { api } from "@/src/lib/api-client";
import { normalizeProfile } from "@/src/modules/profile/model/profile-normalizers";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function fetchProfileData(): Promise<ProfileScoreData> {
  return api.get<ApiRecord>("/users/profile").then(normalizeProfile);
}

export function selectAvatar(seed: string) {
  return api.post<void>("/users/avatar/select", { seed });
}

export function deleteAccount() {
  return api.delete<void>("/users/account");
}
