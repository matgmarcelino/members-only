import { Router } from "express";
import * as joinController from "../controllers/joinController.js";
import { ensureAuthenticated } from "../middleware/ensureAuthenticated.js";

const router = Router();

router.get("/join", ensureAuthenticated, joinController.joinGet);
router.post("/join", ensureAuthenticated, joinController.joinPost);

export default router;
