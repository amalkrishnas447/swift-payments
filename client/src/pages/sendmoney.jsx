
import { useState, useContext } from "react";
import { AuthContext } from "../../authContext.jsx";

const Send = () => {

    const [number, setnumber] = useState("");
    const [amount, setamount] = useState("");
    const [pin, setpin] = useState("");

    const [message, setmessage] = useState("");
    const [success, setsuccess] = useState(null);
    const [loading, setloading] = useState(false);

    const { token } = useContext(AuthContext);

    const handleSend = async () => {

        setmessage("");
        setsuccess(null);

        if (!number.trim() || !pin.trim() || !amount) {
            setmessage("Please fill all the details");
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
                "http://localhost:5000/api/user/send-money",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        accountNumber: number.trim(),
                        amount: amount,
                        pin: String(pin).trim()
                    })
                }
            );

            const data = await response.json();

            console.log("Send money response:", data);

            if (data.success) {
                setsuccess(true);
                setmessage(data.message);

                setnumber("");
                setamount("");
                setpin("");
            } else {
                setsuccess(false);
                setmessage(data.message || "Money transfer failed");
            }

        } catch (error) {
            console.error("Send money error:", error);

            setsuccess(false);
            setmessage("Unable to connect to the server. Try again.");
        } finally {
            setloading(false);
        }
    };

    return (
        <div className="bg-[#0B1F3A] min-h-screen flex items-center justify-center">

            <div className="border border-white gap-4 rounded-xl p-10 flex flex-col items-center justify-center">

                <h1 className="text-white">
                    Receiver's Account Number
                </h1>

                <input
                    type="text"
                    placeholder="Enter account number"
                    value={number}
                    onChange={(e) => setnumber(e.target.value)}
                    className="bg-white border border-black rounded-md p-2 text-black"
                />

                <h1 className="text-white">Enter Amount</h1>

                <input
                    type="number"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setamount(e.target.value)}
                    className="bg-white border border-black rounded-md p-2 text-black"
                />

                <h1 className="text-white">Enter PIN</h1>

                <input
                    type="password"
                    placeholder="Enter PIN"
                    value={pin}
                    onChange={(e) => setpin(e.target.value)}
                    className="bg-white border border-black rounded-md p-2 text-black"
                />

                <button
                    onClick={handleSend}
                    disabled={loading}
                    className="p-4 cursor-pointer bg-[#0B1F3A] border border-2 text-white rounded-xl"
                >
                    {loading ? "Sending..." : "Send Money"}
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

export default Send;
