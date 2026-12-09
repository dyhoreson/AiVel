import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View
} from "react-native";
import { api } from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

type Classroom = {
  id: string;
  nome: string;
  descricao: string;
  total_estudantes?: number;
  professor_nome?: string;
};

type ClassParticipant = {
  id: string;
  nome: string;
  email: string;
};

type ClassroomDetails = Classroom & {
  token_convite?: string;
  participantes?: ClassParticipant[];
};

export default function ClassesScreen() {
  const { user } = useAuth();
  const isTeacher = user?.tipoUsuario === "professor";
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassroomDetails | null>(null);
  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setMessage("");
    try {
      const response = await api.get("/classes");
      setClassrooms(response.data.turmas);
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível carregar as turmas.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  async function openClass(classroom: Classroom) {
    setMessage("");
    try {
      const response = await api.get(`/classes/${classroom.id}`);
      setSelectedClass({
        ...response.data.turma,
        participantes: response.data.participantes || []
      });
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível abrir a turma.");
    }
  }

  async function createClass() {
    setMessage("");
    if (className.trim().length < 2 || description.trim().length < 3) {
      setMessage("Informe o nome e uma breve descrição da turma.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/classes", {
        nome: className.trim(),
        descricao: description.trim()
      });
      setClassName("");
      setDescription("");
      setShowCreate(false);
      await refresh();
      setMessage("Turma criada.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível criar a turma.");
    } finally {
      setSaving(false);
    }
  }

  async function addStudent() {
    if (!selectedClass || studentCode.trim().length !== 24) {
      setMessage("Informe o ID de estudante com 24 caracteres.");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const response = await api.post(`/classes/${selectedClass.id}/students`, {
        codigo_aluno: studentCode.trim()
      });
      setStudentCode("");
      await openClass(selectedClass);
      await refresh();
      setMessage(response.data.added
        ? "Estudante adicionado à turma."
        : "Este estudante já fazia parte da turma.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível adicionar o estudante.");
    } finally {
      setSaving(false);
    }
  }

  async function removeStudent(studentId: string) {
    if (!selectedClass) return;
    setSaving(true);
    setMessage("");
    try {
      await api.delete(`/classes/${selectedClass.id}/students/${studentId}`);
      await openClass(selectedClass);
      await refresh();
      setMessage("Estudante removido da turma.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível remover o estudante.");
    } finally {
      setSaving(false);
    }
  }

  async function shareInvitation() {
    if (!selectedClass?.token_convite) return;
    const url = Linking.createURL(`/class-invite/${selectedClass.token_convite}`);
    try {
      await Share.share({
        message: `Convite para a turma ${selectedClass.nome}: ${url}`
      });
    } catch (error: any) {
      setMessage(error.message || "Não foi possível compartilhar o convite.");
    }
  }

  async function deleteSelectedClass() {
    if (!selectedClass) return;
    setSaving(true);
    setMessage("");
    try {
      await api.delete(`/classes/${selectedClass.id}`);
      setSelectedClass(null);
      await refresh();
      setMessage("Turma excluída.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível excluir a turma.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteClass() {
    Alert.alert(
      "Excluir turma",
      "A turma será removida. Desafios já criados manterão os participantes registrados.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: () => void deleteSelectedClass() }
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.champagneGold} />
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Minhas turmas</Text>
        <Text style={styles.subtitle}>
          {isTeacher
            ? "Organize seus estudantes por turma e acompanhe o aprendizado nos desafios."
            : "Acesse as turmas às quais seus professores adicionaram você."}
        </Text>

        {isTeacher ? (
          <>
            <Pressable style={styles.button} onPress={() => setShowCreate((current) => !current)}>
              <Text style={styles.buttonText}>
                {showCreate ? "Cancelar" : "＋ Criar turma"}
              </Text>
            </Pressable>
            {showCreate ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Nova turma</Text>
                <TextInput
                  value={className}
                  onChangeText={setClassName}
                  maxLength={100}
                  placeholder="Nome da turma ou matéria"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  maxLength={500}
                  multiline
                  placeholder="Breve descrição do conteúdo ou da turma"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { minHeight: 88, textAlignVertical: "top" }]}
                />
                <Pressable
                  disabled={saving}
                  style={[styles.button, saving && { opacity: 0.6 }]}
                  onPress={() => void createClass()}
                >
                  <Text style={styles.buttonText}>
                    {saving ? "Criando..." : "Criar turma"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : null}

        {message ? <Text style={styles.error}>{message}</Text> : null}

        {classrooms.length === 0 ? (
          <Text style={styles.cardText}>
            {isTeacher ? "Você ainda não criou turmas." : "Você ainda não participa de turmas."}
          </Text>
        ) : classrooms.map((classroom) => (
          <Pressable
            key={classroom.id}
            style={styles.card}
            onPress={() => void openClass(classroom)}
          >
            <Text style={styles.cardTitle}>{classroom.nome}</Text>
            <Text style={styles.cardText}>{classroom.descricao}</Text>
            <Text style={styles.cardText}>
              {isTeacher
                ? `${classroom.total_estudantes || 0} estudantes`
                : `Professor(a): ${classroom.professor_nome || ""}`}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Modal
        visible={Boolean(selectedClass)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedClass(null)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.65)",
            padding: 18
          }}
        >
          <View
            style={{
              maxHeight: "85%",
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 18,
              padding: 18
            }}
          >
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.title}>{selectedClass?.nome}</Text>
              <Text style={styles.cardText}>{selectedClass?.descricao}</Text>
              {message ? <Text style={styles.error}>{message}</Text> : null}

              {isTeacher ? (
                <>
                  <Pressable style={styles.button} onPress={() => void shareInvitation()}>
                    <Text style={styles.buttonText}>Compartilhar link de convite</Text>
                  </Pressable>
                  <Text style={styles.cardTitle}>Adicionar estudante pelo ID</Text>
                  <TextInput
                    value={studentCode}
                    onChangeText={setStudentCode}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={24}
                    placeholder="ID de estudante"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                  <Pressable
                    disabled={saving}
                    style={[styles.button, saving && { opacity: 0.6 }]}
                    onPress={() => void addStudent()}
                  >
                    <Text style={styles.buttonText}>Adicionar à turma</Text>
                  </Pressable>
                  <Text style={styles.cardTitle}>Estudantes</Text>
                  {selectedClass?.participantes?.length ? selectedClass.participantes.map((student) => (
                    <View key={student.id} style={styles.card}>
                      <Text style={styles.cardTitle}>{student.nome}</Text>
                      <Text style={styles.cardText}>{student.email}</Text>
                      <Pressable
                        disabled={saving}
                        onPress={() => void removeStudent(student.id)}
                        style={{ marginTop: 8 }}
                      >
                        <Text style={styles.error}>Remover da turma</Text>
                      </Pressable>
                    </View>
                  )) : <Text style={styles.cardText}>Nenhum estudante nesta turma.</Text>}
                  <Pressable
                    disabled={saving}
                    style={[styles.button, { backgroundColor: colors.danger }]}
                    onPress={confirmDeleteClass}
                  >
                    <Text style={styles.buttonText}>Excluir turma</Text>
                  </Pressable>
                </>
              ) : (
                <Text style={styles.cardText}>
                  Professor(a): {selectedClass?.professor_nome}
                </Text>
              )}
              <Pressable
                style={[styles.button, { backgroundColor: colors.slate }]}
                onPress={() => {
                  setSelectedClass(null);
                  setMessage("");
                }}
              >
                <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Fechar</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
