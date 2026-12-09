import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useAuth } from "../src/context/AuthContext";
import { colors } from "../src/theme/colors";
import { styles } from "../src/theme/styles";

export default function LoginScreen() {
  const { login } = useAuth();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    try {
      await login(email.trim(), senha);
      const inviteMatch = typeof redirect === "string"
        ? redirect.match(/^\/class-invite\/([a-fA-F0-9]{48})$/)
        : null;
      if (inviteMatch) {
        router.replace({
          pathname: "/class-invite/[token]",
          params: { token: inviteMatch[1] }
        });
      } else {
        router.replace("/(tabs)");
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Não foi possível entrar");
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.authScreenContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.authCard}>
        <Text style={styles.brandTitle}>AIVEL</Text>
        <Text style={styles.brandTagline}>INTELLIGENCE · KNOWLEDGE · EVOLUTION</Text>
        <View style={styles.authDivider} />
        <Text style={styles.authHeadline}>Learn smarter. Evolve further.</Text>
        <Text style={[styles.subtitle, { textAlign: "center" }]}>
          Aprenda de forma inteligente. Evolua cada vez mais.
        </Text>
        <Text style={styles.label}>E-mail</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
          placeholder="estudante@exemplo.com"
          placeholderTextColor={colors.muted}
          selectionColor={colors.champagneGold}
        />
        <Text style={styles.label}>Senha</Text>
        <TextInput
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          style={styles.input}
          placeholderTextColor={colors.muted}
          selectionColor={colors.champagneGold}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={submit}>
          <Text style={styles.buttonText}>Entrar</Text>
        </Pressable>
        <Link
          href="/register"
          style={{ marginTop: 18, textAlign: "center", color: colors.champagneGold }}
        >
          Criar conta
        </Link>
      </View>
    </ScrollView>
  );
}
