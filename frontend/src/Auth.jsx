
import { useState } from "react";

const AUTH_API = "https://nexcart-backend-jlt2.onrender.com/api/auth";

function Auth({ onLogin, onClose }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const endpoint = isRegister ? "register" : "login";

      const response = await fetch(`${AUTH_API}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (isRegister) {
        alert("Registration successful! Please log in.");
        setIsRegister(false);
        setPassword("");
      } else {
        localStorage.setItem("nexcartToken", data.token);
        localStorage.setItem("nexcartUser", JSON.stringify(data.user));

        onLogin(data.user, data.token);
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={overlayStyle}>
      <div style={panelStyle}>
        <button onClick={onClose} style={closeStyle}>
          ✕
        </button>

        <h2 style={{ color: "#0f766e" }}>
          {isRegister ? "Create NexCart Account" : "Welcome Back"}
        </h2>

        <p>
          {isRegister
            ? "Register to start shopping."
            : "Login to your NexCart account."}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <input
              style={inputStyle}
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            style={inputStyle}
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            style={inputStyle}
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit" disabled={loading} style={submitStyle}>
            {loading
              ? "Please wait..."
              : isRegister
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        <p style={{ marginTop: "20px" }}>
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}
        </p>

        <button
          onClick={() => setIsRegister(!isRegister)}
          style={switchStyle}
        >
          {isRegister ? "Login Here" : "Register Here"}
        </button>
      </div>
    </div>
  );
}

const overlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15,23,42,0.7)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
  padding: "20px",
};

const panelStyle = {
  position: "relative",
  background: "white",
  padding: "35px",
  borderRadius: "16px",
  width: "100%",
  maxWidth: "420px",
  textAlign: "center",
};

const closeStyle = {
  position: "absolute",
  top: "15px",
  right: "15px",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  fontSize: "20px",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "13px",
  marginTop: "15px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
};

const submitStyle = {
  width: "100%",
  padding: "14px",
  marginTop: "20px",
  background: "#0f766e",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const switchStyle = {
  background: "transparent",
  color: "#0f766e",
  border: "none",
  cursor: "pointer",
  fontWeight: "bold",
};

export default Auth;
