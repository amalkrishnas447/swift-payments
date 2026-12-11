import "dotenv/config";
import nodemailer from "nodemailer";

console.log("Nodemailer user loaded:", !!process.env.EMAIL_USER);
console.log("Nodemailer password loaded:", !!process.env.EMAIL_PASS);

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER?.trim(),
        pass: process.env.EMAIL_PASS?.replace(/\s/g, "")
    }
});

export default transporter;