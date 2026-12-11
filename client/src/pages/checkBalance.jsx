
import { useState, useContext } from "react";
import { AuthContext } from "../../authContext.jsx";

const Balance = () => {
    const [pin, setpin] = useState("");
    const [message, setmessage] = useState("");
    const [success, setsuccess] = useState(null);
    const [loading, setloading] = useState(false);

    const { token } = useContext(AuthContext);

    const check = async () => {
        setmessage("");
        setsuccess(null);

        if (!pin) {
            setmessage("Please enter your PIN");
            setsuccess(false);
            return;
        }

        if (!token) {
            setmessage("Please login again");
            setsuccess(false);
            return;
        }

        try {
            setloading(true);

            const response = await fetch(
                "http://localhost:5000/api/user/balance",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        pin: String(pin).trim()
                    })
                }
            );

            const data = await response.json();

            console.log("Balance response:", data);

            if (data.success) {
                setsuccess(true);
                setmessage(data.message);
                setpin("");
            } else {
                setsuccess(false);
                setmessage(data.message || "Unable to check balance");
            }

        } catch (error) {
            console.error("Balance error:", error);
            setsuccess(false);
            setmessage("Unable to check your balance");
        } finally {
            setloading(false);
        }
    };

    return (
        <div className="bg-[#0B1F3A] min-h-screen flex items-center justify-center">
            <div className="border border-white gap-4 rounded-xl p-10 flex flex-col items-center justify-center">

                <h1 className="text-white">
                    Enter PIN To Check Balance
                </h1>

                <input
                    value={pin}
                    onChange={(e) => setpin(e.target.value)}
                    type="password"
                    maxLength={4}
                    placeholder="Enter PIN"
                    className="bg-white border border-black rounded-md p-2 text-black"
                />

                <button
                    onClick={check}
                    disabled={loading}
                    className="p-4 text-white cursor-pointer bg-[#0B1F3A] border border-white border-2
                   rounded-xl"
                >
                    {loading ? "Checking..." : "Check Balance"}
                </button>

                {message && (
                    <p className={success
                        ? "text-green-400 font-semibold"
                        : "text-red-400 font-semibold"
                    }>
                        {message}
                    </p>
                )}

            </div>
        </div>
    );
};

export default Balance;
