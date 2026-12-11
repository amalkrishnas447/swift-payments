
import bcrypt from "bcryptjs";
import crypto from "crypto";
import transporter from "../config/nodemailer.js";
import pool from "../config/db.js";
import { generateToken } from "../config/tok.js";

// ==========================================
// 1. REGISTER
// ==========================================

export const register = async (req, res) => {
    const { username, email, password, pin } = req.body;

    try {
        if (!username || !email || !password || !pin) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        // Check whether email or username already exists
        const check = await pool.query(
            `SELECT email, username
             FROM users
             WHERE email = $1 OR username = $2`,
            [email, username]
        );

        if (check.rows.length > 0) {
            const existingUser = check.rows[0];

            if (existingUser.email === email) {
                return res.json({
                    success: false,
                    message: "Email already registered. Please login."
                });
            }

            if (existingUser.username === username) {
                return res.json({
                    success: false,
                    message: "Username already exists"
                });
            }
        }

        // Generate OTP
        const otp = crypto.randomInt(100000, 1000000).toString();

        // Hash OTP
        const hashedOtp = await bcrypt.hash(otp, 10);

        // Store OTP in database
        const result = await pool.query(
            `INSERT INTO login_otps(email, otp_hash, expires_at)
             VALUES($1, $2, NOW() + INTERVAL '5 minutes')
             RETURNING id`,
            [email, hashedOtp]
        );

        try {
            // Send OTP
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Verify your email",
                text: `Your OTP is ${otp}. It expires in 5 minutes.`
            });
        } catch (mailError) {
            // Remove OTP if email sending fails
            await pool.query(
                "DELETE FROM login_otps WHERE id = $1",
                [result.rows[0].id]
            );

            throw mailError;
        }

        return res.json({
            success: true,
            message: "OTP sent to your email"
        });

    } catch (error) {
        console.error("Registration error:", error);

        return res.json({
            success: false,
            message: "Internal error. Please try again."
        });
    }
};


// ==========================================
// 2. VERIFY REGISTRATION OTP
// ==========================================

export const verifyOTPregister = async (req, res) => {
    const { email, otp, password, pin, username } = req.body;

    let client;

    try {
        if (!email || !otp || !password || !pin || !username) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        // Find latest OTP
        const result = await pool.query(
            `SELECT id, otp_hash, expires_at, consumed_at
             FROM login_otps
             WHERE email = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [email]
        );

        const otpRecord = result.rows[0];

        if (!otpRecord) {
            return res.json({
                success: false,
                message: "OTP not found"
            });
        }

        if (otpRecord.consumed_at) {
            return res.json({
                success: false,
                message: "OTP has already been used"
            });
        }

        if (new Date(otpRecord.expires_at) < new Date()) {
            return res.json({
                success: false,
                message: "OTP has expired"
            });
        }

        // Compare OTP
        const isValid = await bcrypt.compare(
            otp,
            otpRecord.otp_hash
        );

        if (!isValid) {
            return res.json({
                success: false,
                message: "Incorrect OTP"
            });
        }

        // Hash password and PIN
        const hashedPassword = await bcrypt.hash(password, 10);
        const hashedPin = await bcrypt.hash(pin, 10);

        // Generate account number
        const accountNumber = crypto.randomInt(10000000, 100000000).toString();

        // Start transaction
        client = await pool.connect();

        await client.query("BEGIN");

        // Create user
        const newUser = await client.query(
            `INSERT INTO users(
                username,
                email,
                password_hash,
                security_pin_hash,
                account_number
            )
            VALUES($1, $2, $3, $4, $5)
            RETURNING id, username, email, account_number`,
            [username, email, hashedPassword, hashedPin, accountNumber]
        );

        // Consume OTP
        const consumed = await client.query(
            `UPDATE login_otps
             SET consumed_at = NOW()
             WHERE id = $1
             AND consumed_at IS NULL
             AND expires_at > NOW()
             RETURNING id`,
            [otpRecord.id]
        );

        if (consumed.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "OTP expired or already used"
            });
        }

        // Commit transaction
        await client.query("COMMIT");

        // Generate JWT using actual user ID
        const token = generateToken(newUser.rows[0].id);

        return res.json({
            success: true,
            message: "Account registered successfully",
            token,
            user: newUser.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Registration OTP error:", error);

        return res.json({
            success: false,
            message: "Server error"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==========================================
// 3. LOGIN
// ==========================================

export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        // Find user
        const check = await pool.query(
            `SELECT id, email, password_hash
             FROM users
             WHERE email = $1`,
            [email]
        );

        const user = check.rows[0];

        if (!user) {
            return res.json({
                success: false,
                message: "Account not registered. Please register."
            });
        }

        // Verify password
        const passwordCheck = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordCheck) {
            return res.json({
                success: false,
                message: "Incorrect password"
            });
        }

        // Generate OTP
        const otp = crypto.randomInt(100000, 1000000).toString();

        const hashedOtp = await bcrypt.hash(otp, 10);

        // Store OTP first
        const result = await pool.query(
            `INSERT INTO login_otps(email, otp_hash, expires_at)
             VALUES($1, $2, NOW() + INTERVAL '5 minutes')
             RETURNING id`,
            [email, hashedOtp]
        );

        try {
            // Send OTP
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Verify your login",
                text: `Your OTP is ${otp}. It expires in 5 minutes.`
            });
        } catch (mailError) {
            await pool.query(
                "DELETE FROM login_otps WHERE id = $1",
                [result.rows[0].id]
            );

            throw mailError;
        }

        return res.json({
            success: true,
            message: "OTP sent to your email"
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.json({
            success: false,
            message: "Server error"
        });
    }
};


// ==========================================
// 4. VERIFY LOGIN OTP
// ==========================================

export const verifyLogin = async (req, res) => {
    const { email, otp } = req.body;

    try {
        if (!email || !otp) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        // Find latest OTP
        const result = await pool.query(
            `SELECT id, otp_hash, expires_at, consumed_at
             FROM login_otps
             WHERE email = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [email]
        );

        const otpRecord = result.rows[0];

        if (!otpRecord) {
            return res.json({
                success: false,
                message: "OTP not found"
            });
        }

        if (otpRecord.consumed_at) {
            return res.json({
                success: false,
                message: "OTP has already been used"
            });
        }

        if (new Date(otpRecord.expires_at) < new Date()) {
            return res.json({
                success: false,
                message: "OTP has expired"
            });
        }

        // Compare OTP
        const isValid = await bcrypt.compare(
            otp,
            otpRecord.otp_hash
        );

        if (!isValid) {
            return res.json({
                success: false,
                message: "Incorrect OTP"
            });
        }

        // Consume OTP only if it is still valid and unused
        const consumed = await pool.query(
            `UPDATE login_otps
             SET consumed_at = NOW()
             WHERE id = $1
             AND consumed_at IS NULL
             AND expires_at > NOW()
             RETURNING id`,
            [otpRecord.id]
        );

        if (consumed.rows.length === 0) {
            return res.json({
                success: false,
                message: "OTP expired or already used"
            });
        }

        // Find actual user ID
        const userResult = await pool.query(
            `SELECT id, username, email
             FROM users
             WHERE email = $1`,
            [email]
        );

        const user = userResult.rows[0];

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        // Generate token using actual user ID
        const token = generateToken(user.id);

        return res.json({
            success: true,
            message: "Successfully logged in",
            token,
            user
        });

    } catch (error) {
        console.error("Login OTP verification error:", error);

        return res.json({
            success: false,
            message: "Server error"
        });
    }
};


// ==========================================
// 5. SEND MONEY
// ==========================================

 export const sendMoney = async (req, res) => {
    const { accountNumber, amount, pin } = req.body;

    const id = req.user.id;

    let client;

    try {
        if (!accountNumber || !amount || !pin) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        // Validate amount: positive number, maximum 2 decimal places
        const amountString = String(amount);

        if (!/^\d+(\.\d{1,2})?$/.test(amountString) ||
            Number(amountString) <= 0) {
            return res.json({
                success: false,
                message: "Enter a valid positive amount"
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        // Find receiver
        const receiverResult = await client.query(
            `SELECT id, account_number
             FROM users
             WHERE account_number = $1`,
            [accountNumber]
        );

        const receiver = receiverResult.rows[0];

        if (!receiver) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "Incorrect account number"
            });
        }

        // Prevent sending money to yourself
        if (String(receiver.id) === String(id)) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "You cannot send money to yourself"
            });
        }

        // Lock both accounts in consistent ID order
        const accounts = await client.query(
            `SELECT id, balance, security_pin_hash, account_number
             FROM users
             WHERE id IN ($1, $2)
             ORDER BY id
             FOR UPDATE`,
            [id, receiver.id]
        );

        const sender = accounts.rows.find(
            account => String(account.id) === String(id)
        );

        const lockedReceiver = accounts.rows.find(
            account => String(account.id) === String(receiver.id)
        );

        if (!sender || !lockedReceiver) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "Account not found"
            });
        }

        // Verify PIN
        const pinValidation = await bcrypt.compare(
            pin,
            sender.security_pin_hash
        );

        if (!pinValidation) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "Incorrect PIN"
            });
        }

        // Deduct money only if sufficient balance exists
        const debit = await client.query(
            `UPDATE users
             SET balance = balance - $1
             WHERE id = $2
             AND balance >= $1
             RETURNING balance`,
            [amountString, id]
        );

        if (debit.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "Insufficient balance"
            });
        }

        // Credit receiver
        const credit = await client.query(
            `UPDATE users
             SET balance = balance + $1
             WHERE id = $2
             RETURNING balance`,
            [amountString, receiver.id]
        );

        if (credit.rows.length === 0) {
            throw new Error("Receiver credit failed");
        }

        // Both operations succeeded
        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Money sent successfully"
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Money transfer error:", error);

        return res.json({
            success: false,
            message: "Internal error. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

//check balance

export const balance = async (req, res) => {
    console.log("BALANCE CONTROLLER REACHED");

    try {
        const { pin } = req.body;

        // Support either JWT payload naming convention
        const id = req.user?.id ?? req.user?.userId;

        if (!id || !pin) {
            return res.json({
                success: false,
                message: "Missing details"
            });
        }

        const val = await pool.query(
            `SELECT balance, security_pin_hash
             FROM users
             WHERE id = $1`,
            [id]
        );

        const user = val.rows[0];

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const pinValidation = await bcrypt.compare(
            String(pin).trim(),
            user.security_pin_hash
        );

        if (!pinValidation) {
            return res.json({
                success: false,
                message: "Incorrect PIN"
            });
        }

        return res.json({
            success: true,
            message: `Your balance is ₹${user.balance}`,
            balance: user.balance
        });

    } catch (error) {
        console.error("Balance error:", error);

        return res.json({
            success: false,
            message: "Internal error. Please try again."
        });
    }
};



// ==========================================
// 7. CHECK ACCOUNT NUMBER
// ==========================================


export const checkAccountNumber = async (req, res) => {
    const id = req.user.id;

    try {
        const { pin } = req.body;

        if (!pin) {
            return res.json({
                success: false,
                message: "Please enter your PIN"
            });
        }

        const check = await pool.query(
            `SELECT account_number, security_pin_hash
             FROM users
             WHERE id = $1`,
            [id]
        );

        const user = check.rows[0];

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const pinValidation = await bcrypt.compare(
            String(pin),
            user.security_pin_hash
        );

        if (!pinValidation) {
            return res.json({
                success: false,
                message: "Incorrect PIN"
            });
        }

        return res.json({
            success: true,
            message: `Your account number is ${user.account_number}`,
            accountNumber: user.account_number
        });

    } catch (error) {
        console.error("Account number error:", error);

        return res.json({
            success: false,
            message: "Internal error. Please try again."
        });
    }
};
