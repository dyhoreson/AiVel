import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { api } from "../../src/services/api";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

type Quiz = {
  id: string;
  titulo: string;
  descricao?: string;
  categoria?: string;
  nivel?: string;
  quantidade_questoes: number;
  autor: string;
};

export default function CommunityScreen() {
  const [busca, setBusca] = useState("");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/community", {
        params: busca ? { busca } : {}
      });
      setQuizzes(response.data.quizzes);
    } catch (_error) {
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(quizId: string) {
    setMessage("");
    try {
      await api.post(`/community/quizzes/${quizId}/save`);
      setMessage("Quiz salvo na biblioteca.");
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível salvar");
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Comunidade</Text>
      <TextInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar por título ou tema"
        placeholderTextColor={colors.muted}
        selectionColor={colors.champagneGold}
        style={styles.input}
      />
      <Pressable style={styles.button} onPress={load}>
        <Text style={styles.buttonText}>Pesquisar</Text>
      </Pressable>
      {message ? <Text style={styles.cardText}>{message}</Text> : null}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} color={colors.champagneGold} />
      ) : quizzes.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nenhum quiz encontrado</Text>
        </View>
      ) : (
        quizzes.map((quiz) => (
          <View key={quiz.id} style={styles.card}>
            <Text style={styles.cardTitle}>{quiz.titulo}</Text>
            <Text style={styles.cardText}>
              {quiz.quantidade_questoes} questões · Autor: {quiz.autor}
            </Text>
            {quiz.categoria ? (
              <Text style={styles.cardText}>{quiz.categoria} · {quiz.nivel}</Text>
            ) : null}
            <Pressable style={styles.button} onPress={() => save(quiz.id)}>
              <Text style={styles.buttonText}>Salvar na biblioteca</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}
