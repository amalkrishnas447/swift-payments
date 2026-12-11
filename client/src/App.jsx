
import { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { AuthContext } from "../authContext.jsx";

import LoginPage from "./pages/login.jsx";
import Home from "./pages/home.jsx";
import Send from "./pages/sendmoney.jsx";
import Balance from "./pages/checkBalance.jsx";
import Acc from "./pages/checAcc.jsx";

function App() {
    const { authUser } = useContext(AuthContext);

    if (!authUser) {
        return <LoginPage />;
    }

    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/send-money" element={<Send />} />
            <Route path="/check-balance" element={<Balance />} />
            <Route path="/account-number" element={<Acc />} />

            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
}

export default App;
