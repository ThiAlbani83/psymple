import { getAuth } from "@clerk/express";
import { getAccountState } from "../services/accountService.js";

export async function requireEntitlement(request, response, next) {
  try {
    const { userId } = getAuth(request);
    const accountState = await getAccountState(userId);

    if (!accountState.hasAccess) {
      return response.status(402).json({
        error: "Seu período de avaliação terminou.",
        code: "SUBSCRIPTION_REQUIRED",
        account: accountState,
      });
    }

    request.accountState = accountState;
    return next();
  } catch (error) {
    return next(error);
  }
}
