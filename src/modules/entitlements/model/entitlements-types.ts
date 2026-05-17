export interface EntitlementStatus {
  accessStatus: "subscription" | "trial" | "trial_available" | "trial_expired";
  hasFullAccess: boolean;
  activeSource: string | null;
  eligibleForMonthlyIntroOffer: boolean;
  features: string[];
  trialAvailable: boolean;
  trialStatus: "not_started" | "active" | "expired";
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  subscriptionStatus: string | null;
  subscriptionPlanId: string | null;
  subscriptionHasAccess: boolean;
  subscriptionAccessEndsAt: string | null;
  subscriptionWillCancelAtPeriodEnd: boolean;
  subscriptionCanCancel: boolean;
  subscriptionProvider: string | null;
}
