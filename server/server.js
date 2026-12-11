
import express from "express";
import "dotenv/config";
import cors from "cors";
import dotenv from "dotenv";
import routes from "./routes.js";
import pool from "./config/db.js";
import "dotenv/config";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Server is Live");
});

app.use("/api/user", routes);


app.get("/api/db-check", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT NOW(), current_database()"
        );

        res.json({
            success: true,
            message: "Database connected successfully!",
            database: result.rows[0].current_database,
            time: result.rows[0].now,
        });

    } catch (error) {
        console.error("DATABASE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed",
            error: error.message
        });
    }
});

console.log("Email user loaded:", !!process.env.EMAIL_USER);
console.log("Email password loaded:", !!process.env.EMAIL_PASS);


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server Running At ${PORT}`);
});
