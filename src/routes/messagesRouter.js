import { Router } from "express";
import * as messagesController from "../controllers/messagesController.js";

const router = Router();

router.get("/messages/new", messagesController.messageCreateGet);
router.post("/messages/new", messagesController.messageCreatePost);
router.post("/messages/:id/delete", messagesController.messageDeletePost);

export default router;
