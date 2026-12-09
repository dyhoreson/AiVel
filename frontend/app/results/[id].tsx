import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { styles } from "../../src/theme/styles";

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const params = useLocalSearchParams<{ nota: string; acertos: string; erros: string }>();

  return (
    <View style={styles.centered}>
      <Text style={styles.title}>Tentativa concluída</Text>
      <Text style={styles.subtitle}>
        Nota: {params.nota || "0"} · Acertos: {params.acertos || "0"} · Erros: {params.erros || "0"}
      </Text>
      <Pressable style={styles.button} onPress={() => router.push("/(tabs)/library")}>
        <Text style={styles.buttonText}>Voltar à biblioteca</Text>
      </Pressable>
    </View>
  );
}
