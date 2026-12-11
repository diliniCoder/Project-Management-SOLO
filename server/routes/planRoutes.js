import express from "express";
import { applyPlan, generatePlan, getProjectPlan, schedulePlan } from "../controllers/planController.js";

const planRouter = express.Router();

planRouter.post("/generate", generatePlan);
planRouter.post("/schedule", schedulePlan);
planRouter.post("/apply", applyPlan);
planRouter.get("/:projectId", getProjectPlan);

export default planRouter;
