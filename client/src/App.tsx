import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import PasswordResetPage from "./pages/PasswordResetPage";

export default function App() {
  const { session } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
      <Route path="/register" element={session ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<PasswordResetPage key="forgot" mode="forgot" />} />
      <Route path="/reset-password" element={<PasswordResetPage key="reset" mode="reset" />} />
      <Route path="/" element={session ? <Dashboard /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
