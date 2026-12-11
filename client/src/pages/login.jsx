
import { useState, useContext } from "react";
import { AuthContext } from "../../authContext.jsx";
import logo from "../assets/logo.png";

const LoginPage = () => {
  const [currState, setCurrState] = useState("Register");
  const [username, setusername] = useState("");
  const [email, setemail] = useState("");
  const [password, setpassword] = useState("");
  const [pin, setpin] = useState("");
  const [otp, setotp] = useState("");
  const [dataSubmitted, setdataSubmitted] = useState(false);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const { setToken, setAuthUser } = useContext(AuthContext);

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      let endpoint;
      let body;

      // STEP 1: Request OTP
      if (!dataSubmitted) {
        if (currState === "Register") {
          endpoint = "register";
          body = { username, email, password, pin };
        } else {
          endpoint = "login";
          body = { email, password };
        }
      }

      // STEP 2: Verify OTP
      else {
        if (currState === "Register") {
          endpoint = "verify-register";
          body = { username, email, password, pin, otp };
        } else {
          endpoint = "verify-login";
          body = { email, otp };
        }
      }

      const response = await fetch(
        `http://localhost:5000/api/user/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      console.log("API endpoint:", endpoint);
      console.log("Server response:", data);
      console.log("HTTP status:", response.status);

      if (!data.success) {
        setMessage(data.message || "Something went wrong");
        return;
      }

      // OTP request successful: show OTP input
      if (!dataSubmitted) {
        setdataSubmitted(true);
        setMessage(data.message || "OTP sent successfully");
        return;
      }

      // OTP verification successful: log the user in
      if (data.success && data.token && data.user) {
         console.log("Authentication successful!");
         console.log("User:", data.user);
        localStorage.setItem("token", data.token);

        setToken(data.token);
        setAuthUser(data.user);

        setMessage("Authentication successful!");
      } else {
        setMessage(
          "OTP verified, but the server did not return the token or user details."
        );
      }

    } catch (error) {
      console.error("Authentication error:", error);
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const changeState = (state) => {
    setCurrState(state);
    setdataSubmitted(false);
    setotp("");
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-cover bg-black bg-center flex items-center justify-center gap-8 sm:justify-evenly max-sm:flex-col">

      <img
        src={logo}
        alt="Bankbase logo"
        className="w-[min(30vw,250px)]"
      />

      <form
        onSubmit={onSubmitHandler}
        className="border-2 bg-white/8 text-white border-gray-500 p-6 flex flex-col gap-6 rounded-lg shadow-lg"
      >

        <h2>{currState}</h2>

        {currState === "Register" && !dataSubmitted && (
          <div className="flex flex-col gap-4">

            <input
              onChange={(e) => setusername(e.target.value)}
              value={username}
              type="text"
              placeholder="Full Name"
              required
              className="p-2 border border-gray-500 rounded-md"
            />

            <input
              onChange={(e) => setpin(e.target.value)}
              value={pin}
              type="password"
              placeholder="PIN"
              required
              className="p-2 border border-gray-500 rounded-md"
            />

          </div>
        )}

        {!dataSubmitted && (
          <>
            <input
              onChange={(e) => setemail(e.target.value)}
              value={email}
              type="email"
              placeholder="Email"
              required
              className="p-2 border border-gray-500 rounded-md"
            />

            <input
              onChange={(e) => setpassword(e.target.value)}
              value={password}
              type="password"
              placeholder="Password"
              required
              className="p-2 border border-gray-500 rounded-md"
            />
          </>
        )}

        {dataSubmitted && (
          <input
            onChange={(e) => setotp(e.target.value)}
            value={otp}
            type="text"
            placeholder="Enter OTP"
            required
            className="p-2 border border-gray-500 rounded-md"
          />
        )}

        {message && (
          <p className="text-sm text-amber-300">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="py-3 bg-gradient-to-r from-purple-400 to-violet-600 text-white rounded-md cursor-pointer disabled:opacity-50"
        >
          {loading
            ? "Please wait..."
            : dataSubmitted
              ? "Verify OTP"
              : currState === "Register"
                ? "Register"
                : "Login Now"}
        </button>

        <div className="flex flex-col gap-2">

          {currState === "Register" ? (
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <span
                onClick={() => changeState("Login")}
                className="font-medium text-violet-500 cursor-pointer"
              >
                Login here
              </span>
            </p>
          ) : (
            <p className="text-sm text-gray-600">
              Create an account{" "}
              <span
                onClick={() => changeState("Register")}
                className="font-medium text-violet-500 cursor-pointer"
              >
                Click here
              </span>
            </p>
          )}

        </div>

      </form>
    </div>
  );
};

export default LoginPage;
