import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../../src/services/api";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

type Alternative = { id: string; identificador?: string; texto: string };
type Question = {
  id: string;
  enunciado: string;
  ordem_original: number;
  alternativas: Alternative[];
};

export default function QuizScreen() {
  const { id, challengeId } = useLocalSearchParams<{
    id: string;
    challengeId?: string;
  }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<any>(null);
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState("");
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const startRequest = challengeId
      ? api.post(`/challenges/${challengeId}/start`, { embaralhar_alternativas: true })
      : api.post(`/attempts/quizzes/${id}/start`, { embaralhar_alternativas: true });

    startRequest
      .then((response) => {
        setAttemptId(response.data.attempt.attemptId);
        const savedAnswers = response.data.attempt.respostas || [];
        setAnswers(Object.fromEntries(
          savedAnswers.map((answer: { questao_id: string; alternativa_id: string }) => [
            answer.questao_id,
            answer.alternativa_id
          ])
        ));
        setQuiz({
          titulo: response.data.attempt.titulo,
          questoes: response.data.attempt.questoes
        });
      })
      .catch((err) => setError(err.response?.data?.error?.message || "Erro ao carregar quiz"))
      .finally(() => setLoading(false));
  }, [id, challengeId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  const questions: Question[] = quiz.questoes || [];
  const question = questions[position];

  if (!question) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Quiz vazio</Text>
      </View>
    );
  }

  async function finish() {
    if (savingAnswer) return;
    const respostas = Object.entries(answers).map(([questao_id, alternativa_id]) => ({
      questao_id,
      alternativa_id
    }));

    if (respostas.length !== questions.length) {
      setError("Responda todas as questões antes de finalizar.");
      return;
    }

    try {
      const response = await api.post(`/attempts/${attemptId}/submit`, {
        respostas,
        duracao_segundos: 0
      });
      router.replace(
        `/results/${attemptId}?nota=${response.data.resultado.nota}&acertos=${response.data.resultado.totalAcertos}&erros=${response.data.resultado.totalErros}`
      );
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Não foi possível finalizar");
    }
  }

  async function selectAnswer(questionId: string, alternativeId: string) {
    if (savingAnswer) return;
    const nextAnswers = { ...answers, [questionId]: alternativeId };
    setAnswers(nextAnswers);
    if (challengeId) {
      setSaveError("");
      setSavingAnswer(true);
      try {
        await api.put(`/attempts/${attemptId}/answers`, {
          respostas: [{ questao_id: questionId, alternativa_id: alternativeId }]
        });
      } catch (err: any) {
        setSaveError(err.response?.data?.error?.message || "Não foi possível salvar a resposta");
      } finally {
        setSavingAnswer(false);
      }
      return;
    }
  }

  return (
    <ScrollView style={styles.screen}>
      <Text style={styles.subtitle}>
        Questão {position + 1} de {questions.length}
      </Text>
      <Text style={styles.title}>{quiz.titulo}</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{question.enunciado}</Text>
        {question.alternativas.map((alternative, index) => {
          const selected = answers[question.id] === alternative.id;
          const label = alternative.identificador || String.fromCharCode(65 + index);
          return (
            <Pressable
              key={alternative.id}
              disabled={savingAnswer}
              onPress={() => selectAnswer(question.id, alternative.id)}
              style={[
                styles.card,
                {
                  marginTop: 10,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.light : colors.surface
                }
              ]}
            >
              <Text style={styles.answerText}>
                {label}. {alternative.texto}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {savingAnswer ? <Text style={styles.cardText}>Salvando resposta...</Text> : null}
      {saveError ? <Text style={styles.error}>{saveError} Toque novamente na alternativa para tentar salvar.</Text> : null}

      <View style={{ flexDirection: "row", gap: 10 }}>
        {position > 0 ? (
          <Pressable
            style={[styles.button, { flex: 1, backgroundColor: colors.slate }]}
            disabled={savingAnswer || Boolean(saveError)}
            onPress={() => setPosition((value) => value - 1)}
          >
            <Text style={[styles.buttonText, styles.buttonTextSecondary]}>
              ← Voltar
            </Text>
          </Pressable>
        ) : null}
        {position < questions.length - 1 ? (
          <Pressable
            style={[styles.button, { flex: 1 }]}
            disabled={savingAnswer || Boolean(saveError)}
            onPress={() => setPosition((value) => value + 1)}
          >
            <Text style={styles.buttonText}>Próxima →</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.button, { flex: 1 }, savingAnswer && { opacity: 0.6 }]}
            disabled={savingAnswer}
            onPress={finish}
          >
            <Text style={styles.buttonText}>✓ Finalizar</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
