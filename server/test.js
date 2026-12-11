
import "dotenv/config";
import transporter from "./config/nodemailer.js";

const testEmail = async () => {
    try {
        await transporter.verify();

        console.log("Gmail SMTP connection successful!");

        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: "amaleyyani@gmail.com",
            subject: "Bankbase OTP Test",
            text: "Your Bankbase email service is working!"
        });

        console.log("Email sent:", info.messageId);

    } catch (error) {
        console.error("EMAIL ERROR:", error);
    }
};

testEmail();
