import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

export default function ClassInviteScreen() {
  const { token: routeToken } = useLocalSearchParams<{ token: string }>();
  const token = Array.isArray(routeToken) ? routeToken[0] : routeToken;
  const router = useRouter();
  const { user, loading } = useAuth();
  const [joining, setJoining] = useState(false);
  const [joinedClass, setJoinedClass] = useState("");
  const [error, setError] = useState("");

  async function joinClass() {
    if (!/^[a-fA-F0-9]{48}$/.test(token || "")) {
      setError("Este link de convite é inválido.");
      return;
    }

    setJoining(true);
    setError("");
    try {
      const response = await api.post(`/classes/join/${token}`);
      setJoinedClass(response.data.turma.nome);
    } catch (requestError: any) {
      setError(
        requestError.response?.data?.error?.message
        || "Não foi possível entrar nesta turma."
      );
    } finally {
      setJoining(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.champagneGold} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.authScreenContent}>
      <View style={styles.authCard}>
        <Text style={styles.brandTitle}>Convite para turma</Text>
        {!user ? (
          <>
            <Text style={styles.cardText}>Entre na sua conta de estudante para aceitar o convite.</Text>
            <Pressable
              style={styles.button}
              onPress={() => router.push({
                pathname: "/login",
                params: { redirect: `/class-invite/${token}` }
              })}
            >
              <Text style={styles.buttonText}>Entrar</Text>
            </Pressable>
            <Pressable
              style={{ marginTop: 16 }}
              onPress={() => router.push({
                pathname: "/register",
                params: { redirect: `/class-invite/${token}` }
              })}
            >
              <Text style={{ textAlign: "center", color: colors.champagneGold }}>
                Criar conta de estudante
              </Text>
            </Pressable>
          </>
        ) : user.tipoUsuario !== "estudante" ? (
          <Text style={styles.error}>Somente uma conta de estudante pode entrar em uma turma.</Text>
        ) : joinedClass ? (
          <>
            <Text style={styles.cardText}>Você entrou na turma {joinedClass}.</Text>
            <Pressable
              style={styles.button}
              onPress={() => router.replace("/(tabs)/classes")}
            >
              <Text style={styles.buttonText}>Ver minhas turmas</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.cardText}>Aceite o convite para entrar na turma do professor.</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable
              disabled={joining}
              style={[styles.button, joining && { opacity: 0.6 }]}
              onPress={() => void joinClass()}
            >
              <Text style={styles.buttonText}>
                {joining ? "Entrando..." : "Entrar na turma"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}
