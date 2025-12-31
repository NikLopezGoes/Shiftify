import express from "express";
import { submitAvailability, getUserAvailability } from "../controllers/availability.controller.js";

const router = express.Router();

// Submit availability (creates shifts)
router.post("/submit", submitAvailability);

// Get user availability/shifts
router.get("/user/:userId", getUserAvailability);

export default router;
