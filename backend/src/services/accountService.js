import { Account } from "../models/Account.js";

const TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export async function getOrCreateAccount(ownerId) {
  const now = new Date();

  return Account.findOneAndUpdate(
    { ownerId },
    {
      $setOnInsert: {
        ownerId,
        trialStartedAt: now,
        trialEndsAt: new Date(now.getTime() + TRIAL_DURATION_MS),
        subscriptionStatus: "trialing",
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
}

export function getAccountAccess(account) {
  const now = new Date();

  if (
    account.subscriptionStatus === "active" &&
    (!account.subscriptionEndsAt || account.subscriptionEndsAt > now)
  ) {
    return {
      hasAccess: true,
      planStatus: "active",
      daysRemaining: null,
    };
  }

  if (account.trialEndsAt > now) {
    return {
      hasAccess: true,
      planStatus: "trialing",
      daysRemaining: Math.ceil(
        (account.trialEndsAt.getTime() - now.getTime()) / 86_400_000,
      ),
    };
  }

  return {
    hasAccess: false,
    planStatus: account.subscriptionStatus,
    daysRemaining: 0,
  };
}

export async function getAccountState(ownerId) {
  const account = await getOrCreateAccount(ownerId);
  const access = getAccountAccess(account);

  return {
    hasAccess: access.hasAccess,
    planStatus: access.planStatus,
    trialStartedAt: account.trialStartedAt,
    trialEndsAt: account.trialEndsAt,
    subscriptionEndsAt: account.subscriptionEndsAt,
    daysRemaining: access.daysRemaining,
  };
}
