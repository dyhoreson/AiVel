import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { AuthProvider } from "../src/context/AuthContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar barStyle="light-content" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="quiz/[id]" />
        <Stack.Screen name="results/[id]" />
        <Stack.Screen name="class-invite/[token]" />
      </Stack>
    </AuthProvider>
  );
}
