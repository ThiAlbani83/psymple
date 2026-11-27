import { Router } from "express";
import { getAuth } from "@clerk/express";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { getAccountState } from "../services/accountService.js";

const router = Router();

router.get("/me", requireApiAuth, (request, response) => {
  const { userId } = getAuth(request);
  response.json({ userId });
});

router.get("/account", requireApiAuth, async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    response.json(await getAccountState(userId));
  } catch (error) {
    next(error);
  }
});

export default router;
