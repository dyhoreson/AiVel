import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { api } from "../../src/services/api";
import { colors } from "../../src/theme/colors";
import { useAuth } from "../../src/context/AuthContext";
import { styles } from "../../src/theme/styles";

type LinkedUser = { id: string; nome: string; email: string };

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [linkedUsers, setLinkedUsers] = useState<LinkedUser[]>([]);
  const [invitationCode, setInvitationCode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) return;
    const endpoint = user.tipoUsuario === "professor" ? "/profile/students" : "/profile/teachers";
    api.get(endpoint)
      .then((response) =>
        setLinkedUsers(user.tipoUsuario === "professor"
          ? response.data.students
          : response.data.teachers)
      )
      .catch((error) =>
        setMessage(error.response?.data?.error?.message || "Não foi possível carregar os vínculos")
      );
  }, [user?.id, user?.tipoUsuario]);

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  async function joinTeacher() {
    setMessage("");
    try {
      const response = await api.post("/profile/teachers/join", {
        codigo_convite: invitationCode.trim()
      });
      setLinkedUsers((current) =>
        current.some((teacher) => teacher.id === response.data.teacher.id)
          ? current
          : [...current, response.data.teacher]
      );
      setInvitationCode("");
      setMessage(`Vínculo com ${response.data.teacher.nome} confirmado.`);
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível vincular o professor");
    }
  }

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Perfil</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{user?.nome}</Text>
        <Text style={styles.cardText}>{user?.email}</Text>
        <Text style={styles.cardText}>
          Perfil: {user?.tipoUsuario === "professor" ? "Professor" : "Estudante"}
        </Text>
      </View>
      {user?.tipoUsuario === "professor" ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Seu código permanente de convite</Text>
          <Text selectable style={styles.cardText}>{user.codigoConvite}</Text>
          <Text style={styles.cardText}>
            Compartilhe este código para que estudantes se vinculem a você.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Seu ID de estudante</Text>
            <Text selectable style={styles.cardText}>{user?.codigoAluno}</Text>
            <Text style={styles.cardText}>
              Compartilhe este ID com o professor para entrar em uma turma.
            </Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Vincular-se a um professor</Text>
            <TextInput
              value={invitationCode}
              onChangeText={setInvitationCode}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={24}
              placeholder="Código de convite"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <Pressable style={styles.button} onPress={joinTeacher}>
              <Text style={styles.buttonText}>Vincular professor</Text>
            </Pressable>
          </View>
        </>
      )}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {user?.tipoUsuario === "professor" ? "Estudantes vinculados" : "Professores vinculados"}
        </Text>
        {linkedUsers.length === 0 ? (
          <Text style={styles.cardText}>Nenhum vínculo registrado.</Text>
        ) : linkedUsers.map((linkedUser) => (
          <Text key={linkedUser.id} style={styles.cardText}>
            {linkedUser.nome} · {linkedUser.email}
          </Text>
        ))}
      </View>
      {message ? <Text style={styles.cardText}>{message}</Text> : null}
      <Pressable style={[styles.button, { backgroundColor: colors.danger }]} onPress={signOut}>
        <Text style={styles.buttonText}>Sair</Text>
      </Pressable>
    </ScrollView>
  );
}
