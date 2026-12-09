import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { styles } from "../../src/theme/styles";

export default function HomeScreen() {
  const { user } = useAuth();

  return (
    <ScrollView style={styles.screen}>
      <Text style={styles.title}>Olá, {user?.nome || "estudante"}</Text>
      <Text style={styles.subtitle}>Continue evoluindo nos seus estudos.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Estatísticas</Text>
        <Text style={styles.cardText}>Quizzes respondidos: 0</Text>
        <Text style={styles.cardText}>Pontos acumulados: 0</Text>
        <Text style={styles.cardText}>Tempo de estudo: 0h</Text>
      </View>

      <Link href="/(tabs)/create" asChild>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>Criar novo quiz</Text>
        </Pressable>
      </Link>

      <Link href="/(tabs)/library" asChild>
        <Pressable
          style={StyleSheet.flatten([styles.button, { backgroundColor: colors.slate }])}
        >
          <Text style={[styles.buttonText, styles.buttonTextSecondary]}>
            Abrir biblioteca
          </Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}
