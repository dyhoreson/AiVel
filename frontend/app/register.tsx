import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useAuth } from "../src/context/AuthContext";
import { colors } from "../src/theme/colors";
import { styles } from "../src/theme/styles";

export default function RegisterScreen() {
  const { register } = useAuth();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [tipoUsuario, setTipoUsuario] = useState<"estudante" | "professor">("estudante");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    try {
      await register(nome.trim(), email.trim(), senha, tipoUsuario);
      const inviteMatch = tipoUsuario === "estudante" && typeof redirect === "string"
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
      setError(err.response?.data?.error?.message || "Não foi possível cadastrar");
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
        <Text style={styles.title}>Criar conta</Text>
        <Text style={styles.subtitle}>Comece seus estudos no AIVEL.</Text>
        <Text style={styles.label}>Nome</Text>
        <TextInput
          value={nome}
          onChangeText={setNome}
          style={styles.input}
          placeholderTextColor={colors.muted}
          selectionColor={colors.champagneGold}
        />
        <Text style={styles.label}>E-mail</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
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
        <Text style={styles.label}>Perfil</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {([
            ["estudante", "Estudante"],
            ["professor", "Professor"]
          ] as const).map(([role, label]) => (
            <Pressable
              key={role}
              accessibilityRole="radio"
              accessibilityState={{ selected: tipoUsuario === role }}
              onPress={() => setTipoUsuario(role)}
              style={[
                styles.button,
                {
                  flex: 1,
                  marginTop: 0,
                  backgroundColor: tipoUsuario === role ? colors.primary : colors.slate
                }
              ]}
            >
              <Text
                style={[
                  styles.buttonText,
                  tipoUsuario !== role && styles.buttonTextSecondary
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={submit}>
          <Text style={styles.buttonText}>Cadastrar</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={{ marginTop: 18 }}>
          <Text style={{ textAlign: "center", color: colors.champagneGold }}>
            Voltar ao login
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
