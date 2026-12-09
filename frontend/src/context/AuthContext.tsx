import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { api } from "../services/api";

type User = {
  id: string;
  nome: string;
  email: string;
  tipoUsuario: "estudante" | "professor";
  codigoConvite: string | null;
  codigoAluno: string | null;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  register: (
    nome: string,
    email: string,
    senha: string,
    tipoUsuario: "estudante" | "professor"
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync("aivel_token")
      .then(async (token) => {
        if (!token) return;
        api.defaults.headers.Authorization = `Bearer ${token}`;
        const response = await api.get("/profile/me");
        setUser(response.data.user);
      })
      .catch(() => SecureStore.deleteItemAsync("aivel_token"))
      .finally(() => setLoading(false));
  }, []);

  async function saveSession(token: string) {
    await SecureStore.setItemAsync("aivel_token", token);
    api.defaults.headers.Authorization = `Bearer ${token}`;
  }

  async function login(email: string, senha: string) {
    const response = await api.post("/auth/login", { email, senha });
    await saveSession(response.data.token);
    setUser(response.data.user);
  }

  async function register(
    nome: string,
    email: string,
    senha: string,
    tipoUsuario: "estudante" | "professor"
  ) {
    const response = await api.post("/auth/register", {
      nome,
      email,
      senha,
      tipo_usuario: tipoUsuario
    });
    await saveSession(response.data.token);
    setUser(response.data.user);
  }

  async function logout() {
    await SecureStore.deleteItemAsync("aivel_token");
    delete api.defaults.headers.Authorization;
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return context;
}
