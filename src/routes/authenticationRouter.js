import { Router } from "express";
import * as authenticationController from "../controllers/authenticationController.js";

const router = Router();

router.get("/register", authenticationController.registerGet);
router.post("/register", authenticationController.registerPost);
router.get("/login", authenticationController.loginGet);
router.post("/login", authenticationController.loginPost);
router.get("/logout", authenticationController.logoutGet);
router.post("/logout", authenticationController.logoutPost);

export default router;
