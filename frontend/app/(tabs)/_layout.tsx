import { Tabs } from "expo-router";
import { colors } from "../../src/theme/colors";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerTitle: "AIVEL",
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.ivory,
        headerTitleStyle: { color: colors.champagneGold, fontWeight: "800" },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border
        },
        tabBarActiveTintColor: colors.champagneGold,
        tabBarInactiveTintColor: colors.muted
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início" }} />
      <Tabs.Screen name="create" options={{ title: "Criar" }} />
      <Tabs.Screen name="classes" options={{ title: "Turmas" }} />
      <Tabs.Screen name="challenges" options={{ title: "Desafios" }} />
      <Tabs.Screen name="library" options={{ title: "Biblioteca" }} />
      <Tabs.Screen name="community" options={{ title: "Comunidade" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}
