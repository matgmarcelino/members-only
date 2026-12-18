import { Router } from "express";
import * as joinController from "../controllers/joinController.js";

const router = Router();

router.get("/join", ensureAuthenticated, joinController.joinGet);
router.post("/join", ensureAuthenticated, joinController.joinPost);

export default router;

function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect("/login");
}
