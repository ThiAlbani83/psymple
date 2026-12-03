import { Account } from "../models/Account.js";
import { env } from "../config/env.js";

const TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const LEGAL_VERSIONS = {
  terms: "2026-12-01",
  privacy: "2026-12-01",
};

export async function getOrCreateAccount(ownerId) {
  return Account.findOneAndUpdate(
    { ownerId },
    {
      $setOnInsert: {
        ownerId,
        subscriptionStatus: "trialing",
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
}

export function getAccountAccess(account) {
  const now = new Date();
  const isUnlimitedTrial = env.unlimitedTrialUserIds.includes(account.ownerId);
  const hasAcceptedLegal = account.legalAcceptances?.some(
    (acceptance) =>
      acceptance.termsVersion === LEGAL_VERSIONS.terms &&
      acceptance.privacyVersion === LEGAL_VERSIONS.privacy,
  );

  if (!hasAcceptedLegal) {
    return {
      hasAccess: false,
      planStatus: "awaiting_acceptance",
      daysRemaining: null,
    };
  }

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

  if (isUnlimitedTrial) {
    return {
      hasAccess: true,
      planStatus: "trialing",
      daysRemaining: null,
      isUnlimitedTrial: true,
    };
  }

  if (account.trialEndsAt && account.trialEndsAt > now) {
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

export async function acceptLegalTerms(
  ownerId,
  { acceptedTerms, acceptedPrivacy, marketingConsent, source },
) {
  const account = await getOrCreateAccount(ownerId);
  const alreadyAccepted = account.legalAcceptances.some(
    (acceptance) =>
      acceptance.termsVersion === LEGAL_VERSIONS.terms &&
      acceptance.privacyVersion === LEGAL_VERSIONS.privacy,
  );

  if (!acceptedTerms || !acceptedPrivacy) {
    throw new Error("Confirme a leitura dos documentos obrigatórios.");
  }

  if (!alreadyAccepted) {
    const now = new Date();
    account.legalAcceptances.push({
      termsVersion: LEGAL_VERSIONS.terms,
      privacyVersion: LEGAL_VERSIONS.privacy,
      marketingConsent: Boolean(marketingConsent),
      acceptedAt: now,
      source: source || "trial-start",
    });

    if (!account.trialStartedAt) {
      account.trialStartedAt = now;
      account.trialEndsAt = new Date(now.getTime() + TRIAL_DURATION_MS);
      account.subscriptionStatus = "trialing";
    }

    await account.save();
  }

  return account;
}

export async function getAccountState(ownerId) {
  const account = await getOrCreateAccount(ownerId);
  const access = getAccountAccess(account);

  return {
    hasAccess: access.hasAccess,
    planStatus: access.planStatus,
    requiresLegalAcceptance: access.planStatus === "awaiting_acceptance",
    legalVersions: LEGAL_VERSIONS,
    latestLegalAcceptance:
      account.legalAcceptances?.at(-1)?.toObject?.() ||
      account.legalAcceptances?.at(-1) ||
      null,
    trialStartedAt: account.trialStartedAt,
    trialEndsAt: account.trialEndsAt,
    subscriptionEndsAt: account.subscriptionEndsAt,
    daysRemaining: access.daysRemaining,
    isUnlimitedTrial: access.isUnlimitedTrial === true,
  };
}
