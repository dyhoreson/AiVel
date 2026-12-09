import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { api } from "../../src/services/api";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

type Quiz = {
  id: string;
  titulo: string;
  descricao?: string;
  quantidade_questoes: number;
};

export default function LibraryScreen() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/community/library")
      .then((response) => setQuizzes(response.data.quizzes))
      .catch(() => setQuizzes([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.champagneGold} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Biblioteca</Text>
      <Text style={styles.subtitle}>Quizzes próprios e quizzes da comunidade.</Text>

      {quizzes.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nenhum quiz disponível</Text>
          <Text style={styles.cardText}>
            Crie um quiz ou salve um quiz da comunidade.
          </Text>
          <Pressable
            style={styles.button}
            onPress={() => router.push("/(tabs)/create")}
          >
            <Text style={styles.buttonText}>Criar quiz</Text>
          </Pressable>
        </View>
      ) : (
        quizzes.map((quiz) => (
          <View key={quiz.id} style={styles.card}>
            <Text style={styles.cardTitle}>{quiz.titulo}</Text>
            <Text style={styles.cardText}>
              {quiz.quantidade_questoes} questões
            </Text>
            <Pressable
              style={styles.button}
              onPress={() => router.push(`/quiz/${quiz.id}`)}
            >
              <Text style={styles.buttonText}>Iniciar nova tentativa</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}
