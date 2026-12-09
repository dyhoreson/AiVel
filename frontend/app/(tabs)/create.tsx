import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { api } from "../../src/services/api";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

export default function CreateQuizScreen() {
  const router = useRouter();
  const [quantity, setQuantity] = useState(50);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function selectAndGenerate() {
    setMessage("");
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      ],
      copyToCacheDirectory: true
    });

    if (result.canceled || !result.assets?.[0]) return;

    const file = result.assets[0];
    const form = new FormData();
    form.append("file", {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || "application/octet-stream"
    } as any);

    setLoading(true);
    try {
      const response = await api.post(`/documents/generate?quantity=${quantity}`, form, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      const quizId = response.data.quiz.id;
      setMessage("Quiz criado com sucesso.");
      router.push(`/quiz/${quizId}`);
    } catch (error: any) {
      setMessage(error.response?.data?.error?.message || "Não foi possível gerar o quiz");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Criar quiz</Text>
      <Text style={styles.subtitle}>Selecione um PDF, DOCX, XLSX ou PPTX.</Text>

      <Text style={styles.label}>Quantidade de questões</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[50, 75, 100].map((value) => (
          <Pressable
            key={value}
            onPress={() => setQuantity(value)}
            style={[
              styles.button,
              {
                flex: 1,
                marginTop: 0,
                backgroundColor: quantity === value ? colors.primary : colors.slate
              }
            ]}
          >
            <Text
              style={[
                styles.buttonText,
                quantity !== value && styles.buttonTextSecondary
              ]}
            >
              {value}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator
          style={{ marginTop: 30 }}
          size="large"
          color={colors.champagneGold}
        />
      ) : (
        <Pressable style={styles.button} onPress={selectAndGenerate}>
          <Text style={styles.buttonText}>Selecionar documento</Text>
        </Pressable>
      )}
      {message ? <Text style={styles.cardText}>{message}</Text> : null}
    </View>
  );
}
