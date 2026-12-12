import { api } from "@/src/lib/api-client";
import { normalizeAvatarSelectResult, normalizeProfile } from "@/src/modules/profile/model/profile-normalizers";
import type { AvatarSelectResult, ProfileScoreData } from "@/src/modules/profile/model/profile-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function fetchProfileData(): Promise<ProfileScoreData> {
  return api.get<ApiRecord>("/users/profile").then(normalizeProfile);
}

export function selectAvatar(seed: string): Promise<AvatarSelectResult> {
  return api
    .post<ApiRecord>("/users/avatar/select", { avatar_seed: seed })
    .then(normalizeAvatarSelectResult);
}

export function deleteAccount() {
  return api.delete<void>("/users/account");
}
