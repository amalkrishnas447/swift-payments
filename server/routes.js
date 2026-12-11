
import express from "express";
import authMiddleware from "./middleware.js";

import {
    register,
    verifyOTPregister,
    login,
    verifyLogin,
    sendMoney,
    balance,
    checkAccountNumber
} from "./controllers/users.js";

const router = express.Router();

// Registration and login routes (public)
router.post("/register", register);
router.post("/verify-register", verifyOTPregister);

router.post("/login", login);
router.post("/verify-login", verifyLogin);

// Banking routes (protected)
router.post("/send-money", authMiddleware, sendMoney);
router.post("/balance", authMiddleware, balance);
router.post("/account-number", authMiddleware, checkAccountNumber);

export default router;
