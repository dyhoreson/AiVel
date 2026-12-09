import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as SecureStore from "expo-secure-store";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View
} from "react-native";
import { api } from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

type ClosingType = "manual_completar" | "manual_bloquear" | "prazo";
type Challenge = {
  id: string;
  quiz_id: string;
  turma_id?: string | null;
  turma_nome?: string | null;
  titulo: string;
  status: "aberto" | "encerrado";
  encerramento_tipo: ClosingType;
  data_limite: string | null;
  total_participantes?: number;
  progresso_total?: number;
  progresso?: number;
  tentativa_id?: string | null;
  finalizada_em?: string | null;
  questoes_respondidas?: number;
  total_questoes?: number;
  nota?: number | null;
};
type Quiz = { id: string; titulo: string; quantidade_questoes: number };
type LinkedStudent = { id: string; nome: string; email: string };
type Classroom = { id: string; nome: string; descricao: string; total_estudantes: number };
type Participant = {
  id: string;
  nome: string;
  email: string;
  status: "nao_iniciado" | "em_andamento" | "finalizado";
  progresso: number;
  questoes_respondidas: number;
  total_questoes: number;
  nota: number | null;
};

const closingOptions: { value: ClosingType; title: string; description: string }[] = [
  {
    value: "manual_completar",
    title: "Encerrar manualmente, permitindo conclusão",
    description: "Bloqueia novos inícios; quem já começou pode terminar."
  },
  {
    value: "manual_bloquear",
    title: "Encerrar manualmente e bloquear",
    description: "Ao encerrar, bloqueia imediatamente novas respostas."
  },
  {
    value: "prazo",
    title: "Encerrar em uma data e horário",
    description: "No prazo, o desafio encerra e as respostas são bloqueadas."
  }
];

function ProgressBar({ value }: { value: number }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{ height: 10, borderRadius: 6, backgroundColor: colors.border, overflow: "hidden" }}
    >
      <View
        style={{
          width: `${percent}%`,
          height: "100%",
          backgroundColor: colors.champagneGold
        }}
      />
    </View>
  );
}

export default function ChallengesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isTeacher = user?.tipoUsuario === "professor";
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [students, setStudents] = useState<LinkedStudent[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [quizId, setQuizId] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [closingType, setClosingType] = useState<ClosingType>("manual_completar");
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 24 * 60 * 60 * 1000));
  const [showIOSPicker, setShowIOSPicker] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setMessage("");
    try {
      const challengeResponse = await api.get("/challenges");
      setChallenges(challengeResponse.data.desafios);
      if (user.tipoUsuario === "professor") {
        const [quizResponse, studentResponse, classResponse] = await Promise.all([
          api.get("/challenges/quizzes"),
          api.get("/profile/students"),
          api.get("/classes")
        ]);
        setQuizzes(quizResponse.data.quizzes);
        setStudents(studentResponse.data.students);
        setClassrooms(classResponse.data.turmas);
      }
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível carregar os desafios.");
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.tipoUsuario]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  function openDeadlinePicker() {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: deadline,
        mode: "date",
        minimumDate: new Date(),
        onValueChange: (_event, chosenDate) => {
          const withDate = new Date(deadline);
          withDate.setFullYear(
            chosenDate.getFullYear(),
            chosenDate.getMonth(),
            chosenDate.getDate()
          );
          DateTimePickerAndroid.open({
            value: withDate,
            mode: "time",
            is24Hour: true,
            onValueChange: (_timeEvent, chosenTime) => {
              const dateTime = new Date(withDate);
              dateTime.setHours(chosenTime.getHours(), chosenTime.getMinutes(), 0, 0);
              setDeadline(dateTime);
            },
            onError: (error) => setMessage(error.message)
          });
        },
        onError: (error) => setMessage(error.message)
      });
      return;
    }
    setShowIOSPicker(true);
  }

  function toggleStudent(studentId: string) {
    setSelectedClassId("");
    setSelectedStudents((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId]
    );
  }

  async function createChallenge() {
    setMessage("");
    if (!quizId || (!selectedClassId && selectedStudents.length === 0)) {
      setMessage("Selecione um quiz e uma turma ou pelo menos um estudante.");
      return;
    }
    if (selectedClassId) {
      const selectedClass = classrooms.find((classroom) => classroom.id === selectedClassId);
      if (!selectedClass || selectedClass.total_estudantes === 0) {
        setMessage("Adicione estudantes à turma antes de criar o desafio.");
        return;
      }
    }
    if (closingType === "prazo" && deadline.getTime() <= Date.now()) {
      setMessage("Escolha um prazo futuro.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/challenges", {
        quiz_id: quizId,
        ...(selectedClassId
          ? { turma_id: selectedClassId }
          : { estudante_ids: selectedStudents }),
        encerramento_tipo: closingType,
        ...(closingType === "prazo" ? { data_limite: deadline.toISOString() } : {})
      });
      setShowCreate(false);
      setQuizId("");
      setSelectedStudents([]);
      setSelectedClassId("");
      await refresh();
      setMessage("Desafio criado.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível criar o desafio.");
    } finally {
      setSaving(false);
    }
  }

  async function showParticipants(challenge: Challenge) {
    setMessage("");
    try {
      const response = await api.get(`/challenges/${challenge.id}`);
      setSelectedChallenge(response.data.challenge);
      setParticipants(response.data.participantes || []);
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível carregar o progresso.");
    }
  }

  async function closeChallenge(challenge: Challenge) {
    setMessage("");
    try {
      await api.post(`/challenges/${challenge.id}/close`);
      await refresh();
      if (selectedChallenge?.id === challenge.id) {
        const response = await api.get(`/challenges/${challenge.id}`);
        setSelectedChallenge(response.data.challenge);
        setParticipants(response.data.participantes || []);
      }
      setMessage("Desafio encerrado.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível encerrar o desafio.");
    }
  }

  async function downloadReport(challenge: Challenge, reportType: "em_andamento" | "finalizado") {
    setMessage("");
    setReportLoading(true);
    try {
      const token = await SecureStore.getItemAsync("aivel_token");
      const baseURL = api.defaults.baseURL?.replace(/\/$/, "");
      const directory = FileSystem.cacheDirectory;
      if (!token || !baseURL || !directory) {
        throw new Error("Não foi possível preparar o download do relatório.");
      }

      const file = await FileSystem.downloadAsync(
        `${baseURL}/challenges/${challenge.id}/report/${reportType}`,
        `${directory}relatorio-${challenge.id}-${reportType}-${Date.now()}.pdf`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (file.status < 200 || file.status >= 300) {
        throw new Error("O servidor não conseguiu gerar o relatório solicitado.");
      }
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error("O compartilhamento de arquivos não está disponível neste dispositivo.");
      }
      await Sharing.shareAsync(file.uri, { mimeType: "application/pdf" });
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || error.message || "Falha ao baixar o relatório.");
    } finally {
      setReportLoading(false);
    }
  }

  function renderChallenge(challenge: Challenge) {
    const progress = isTeacher
      ? Number(challenge.progresso_total || 0)
      : Number(challenge.progresso || 0);
    const canContinue = challenge.tentativa_id
      && !challenge.finalizada_em
      && (challenge.status === "aberto" || challenge.encerramento_tipo === "manual_completar");
    const canStart = challenge.status === "aberto" && !challenge.tentativa_id;

    return (
      <View key={challenge.id} style={styles.card}>
        <Text style={styles.cardTitle}>{challenge.titulo}</Text>
        {challenge.turma_nome ? (
          <Text style={styles.cardText}>Turma: {challenge.turma_nome}</Text>
        ) : null}
        <Text style={styles.cardText}>
          {challenge.status === "aberto" ? "Aberto" : "Encerrado"}
          {challenge.data_limite
            ? ` · Prazo: ${new Date(challenge.data_limite).toLocaleString()}`
            : ""}
        </Text>
        {isTeacher ? (
          <>
            <Text style={styles.cardText}>
              {challenge.total_participantes || 0} participantes · {progress.toFixed(2)}%
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void showParticipants(challenge)}
              style={{ marginTop: 10 }}
            >
              <ProgressBar value={progress} />
              <Text style={styles.cardText}>Toque na barra para ver cada participante</Text>
            </Pressable>
            {challenge.status === "aberto" ? (
              <Pressable
                style={[styles.button, { backgroundColor: colors.slate }]}
                onPress={() => void closeChallenge(challenge)}
              >
                <Text style={[styles.buttonText, styles.buttonTextSecondary]}>
                  Encerrar desafio
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.cardText}>
              {challenge.questoes_respondidas || 0}/{challenge.total_questoes || 0} questões ·{" "}
              {progress.toFixed(2)}%
              {challenge.nota !== null && challenge.nota !== undefined
                ? ` · Nota ${Number(challenge.nota).toFixed(2)}`
                : ""}
            </Text>
            <ProgressBar value={progress} />
            {canStart || canContinue ? (
              <Pressable
                style={styles.button}
                onPress={() =>
                  router.push(`/quiz/${challenge.quiz_id}?challengeId=${challenge.id}`)
                }
              >
                <Text style={styles.buttonText}>
                  {canContinue ? "Continuar desafio" : "Iniciar desafio"}
                </Text>
              </Pressable>
            ) : challenge.finalizada_em ? (
              <Text style={styles.cardText}>Desafio concluído.</Text>
            ) : (
              <Text style={styles.cardText}>Este desafio está encerrado.</Text>
            )}
          </>
        )}
      </View>
    );
  }

  const openChallenges = challenges.filter((challenge) => challenge.status === "aberto");
  const closedChallenges = challenges.filter((challenge) => challenge.status === "encerrado");
  const canDownloadProgress = selectedChallenge?.status === "aberto"
    || (selectedChallenge?.encerramento_tipo === "manual_completar"
      && participants.some((participant) => participant.status === "em_andamento"));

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
        <Text style={styles.title}>
          {isTeacher ? "Desafios registrados" : "Meus desafios"}
        </Text>
        <Text style={styles.subtitle}>
          {isTeacher
            ? "Acompanhe participantes, progresso e relatórios."
            : "Acesse os quizzes atribuídos pelos seus professores."}
        </Text>

        {isTeacher ? (
          <>
            <Pressable style={styles.button} onPress={() => setShowCreate((value) => !value)}>
              <Text style={styles.buttonText}>
                {showCreate ? "Cancelar criação" : "＋ Novo desafio"}
              </Text>
            </Pressable>
            {showCreate ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Escolher quiz</Text>
                {quizzes.length === 0 ? (
                  <>
                    <Text style={styles.cardText}>Crie um quiz antes de montar um desafio.</Text>
                    <Pressable
                      style={styles.button}
                      onPress={() => router.push("/(tabs)/create")}
                    >
                      <Text style={styles.buttonText}>Criar quiz</Text>
                    </Pressable>
                  </>
                ) : quizzes.map((quiz) => (
                  <Pressable
                    key={quiz.id}
                    onPress={() => setQuizId(quiz.id)}
                    style={[
                      styles.card,
                      { borderColor: quizId === quiz.id ? colors.champagneGold : colors.border }
                    ]}
                  >
                    <Text style={styles.cardTitle}>{quiz.titulo}</Text>
                    <Text style={styles.cardText}>{quiz.quantidade_questoes} questões</Text>
                  </Pressable>
                ))}

                <Text style={styles.cardTitle}>Selecionar turma ou estudantes</Text>
                {classrooms.map((classroom) => {
                  const selected = selectedClassId === classroom.id;
                  return (
                    <Pressable
                      key={classroom.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setSelectedClassId(selected ? "" : classroom.id);
                        setSelectedStudents([]);
                      }}
                      style={[
                        styles.card,
                        { borderColor: selected ? colors.champagneGold : colors.border }
                      ]}
                    >
                      <Text style={styles.cardTitle}>
                        {selected ? "✓ " : ""}{classroom.nome}
                      </Text>
                      <Text style={styles.cardText}>
                        {classroom.total_estudantes} estudantes · desafio para toda a turma
                      </Text>
                    </Pressable>
                  );
                })}
                {classrooms.length ? (
                  <Text style={styles.cardText}>Ou escolha participantes individualmente:</Text>
                ) : null}
                {students.length === 0 ? (
                  <Text style={styles.cardText}>
                    Ainda não há estudantes vinculados. Peça que usem seu código no perfil.
                  </Text>
                ) : students.map((student) => {
                  const selected = selectedStudents.includes(student.id);
                  return (
                    <Pressable
                      key={student.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => toggleStudent(student.id)}
                      style={[
                        styles.card,
                        { borderColor: selected ? colors.champagneGold : colors.border }
                      ]}
                    >
                      <Text style={styles.cardTitle}>
                        {selected ? "✓ " : "＋ "}{student.nome}
                      </Text>
                      <Text style={styles.cardText}>{student.email}</Text>
                    </Pressable>
                  );
                })}

                <Text style={styles.cardTitle}>Regra de encerramento</Text>
                {closingOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: closingType === option.value }}
                    onPress={() => setClosingType(option.value)}
                    style={[
                      styles.card,
                      { borderColor: closingType === option.value
                        ? colors.champagneGold
                        : colors.border }
                    ]}
                  >
                    <Text style={styles.cardTitle}>{option.title}</Text>
                    <Text style={styles.cardText}>{option.description}</Text>
                  </Pressable>
                ))}
                {closingType === "prazo" ? (
                  <>
                    <Pressable style={styles.button} onPress={openDeadlinePicker}>
                      <Text style={styles.buttonText}>
                        Prazo: {deadline.toLocaleString()}
                      </Text>
                    </Pressable>
                    {Platform.OS === "ios" && showIOSPicker ? (
                      <View>
                        <DateTimePicker
                          value={deadline}
                          mode="datetime"
                          display="spinner"
                          minimumDate={new Date()}
                          onValueChange={(_event, value) => setDeadline(value)}
                        />
                        <Pressable onPress={() => setShowIOSPicker(false)}>
                          <Text style={[styles.cardText, { textAlign: "center" }]}>Concluir</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </>
                ) : null}
                <Pressable
                  style={[styles.button, saving && { opacity: 0.6 }]}
                  disabled={saving}
                  onPress={() => void createChallenge()}
                >
                  <Text style={styles.buttonText}>
                    {saving ? "Criando..." : "Criar desafio"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : null}

        {message ? <Text style={styles.error}>{message}</Text> : null}

        <Text style={[styles.cardTitle, { marginTop: 20, marginBottom: 10 }]}>Abertos</Text>
        {openChallenges.length === 0 ? (
          <Text style={styles.cardText}>Nenhum desafio aberto.</Text>
        ) : openChallenges.map(renderChallenge)}

        <Text style={[styles.cardTitle, { marginTop: 20, marginBottom: 10 }]}>Encerrados</Text>
        {closedChallenges.length === 0 ? (
          <Text style={styles.cardText}>Nenhum desafio encerrado.</Text>
        ) : closedChallenges.map(renderChallenge)}
      </ScrollView>

      <Modal
        visible={Boolean(selectedChallenge)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedChallenge(null)}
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
            <ScrollView>
              <Text style={styles.title}>Progresso dos participantes</Text>
              <Text style={styles.subtitle}>{selectedChallenge?.titulo}</Text>
              {message ? <Text style={styles.error}>{message}</Text> : null}
              {participants.map((participant) => (
                <View key={participant.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{participant.nome}</Text>
                  <Text style={styles.cardText}>
                    {participant.status === "nao_iniciado"
                      ? "Não iniciado"
                      : participant.status === "em_andamento"
                        ? "Em andamento"
                        : "Finalizado"}
                    {" · "}{participant.questoes_respondidas}/{participant.total_questoes} questões
                    {participant.nota !== null
                      ? ` · Nota ${Number(participant.nota).toFixed(2)}`
                      : ""}
                  </Text>
                  <ProgressBar value={participant.progresso} />
                  <Text style={styles.cardText}>{Number(participant.progresso).toFixed(2)}%</Text>
                </View>
              ))}
              <Pressable
                style={[
                  styles.button,
                  (!canDownloadProgress || reportLoading) && { opacity: 0.5 }
                ]}
                disabled={!canDownloadProgress || reportLoading}
                onPress={() =>
                  selectedChallenge && void downloadReport(selectedChallenge, "em_andamento")
                }
              >
                <Text style={styles.buttonText}>
                  {reportLoading ? "Gerando PDF..." : "Baixar relatório em andamento (PDF)"}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.button,
                  { backgroundColor: colors.slate },
                  (selectedChallenge?.status !== "encerrado" || reportLoading) && { opacity: 0.5 }
                ]}
                disabled={selectedChallenge?.status !== "encerrado" || reportLoading}
                onPress={() =>
                  selectedChallenge && void downloadReport(selectedChallenge, "finalizado")
                }
              >
                <Text style={[styles.buttonText, styles.buttonTextSecondary]}>
                  Baixar relatório finalizado (PDF)
                </Text>
              </Pressable>
              <Pressable
                style={[styles.button, { backgroundColor: colors.slate }]}
                onPress={() => setSelectedChallenge(null)}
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
