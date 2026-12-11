
import { createContext, useState } from "react";

export const AuthContext = createContext();

const AuthProvider = ({ children }) => {

    // Get the saved token when the app starts
    const [token, setToken] = useState(
        localStorage.getItem("token") || null
    );

    // Store logged-in user information
    const [authUser, setAuthUser] = useState(null);

    // Logout function
    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setAuthUser(null);
    };

    const value = {
        token,
        setToken,
        authUser,
        setAuthUser,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;