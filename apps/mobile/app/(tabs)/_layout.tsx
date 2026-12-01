import { Tabs } from "expo-router";
import { Text } from "react-native";

export default function Navigation() {
  return <Tabs screenOptions={{
    headerStyle: { backgroundColor: "#17221C" }, headerTintColor: "#F8FAFC",
    tabBarStyle: { backgroundColor: "#17221C", borderTopColor: "#304438" },
    tabBarActiveTintColor: "#4ADE80", tabBarInactiveTintColor: "#A8B7B0",
    tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
  }}>
    <Tabs.Screen name="index" options={{ title: "Ana Sayfa", headerTitle: "PALETÇİM", tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>⌂</Text> }} />
    <Tabs.Screen name="kesfet" options={{ title: "Keşfet", tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>⌕</Text> }} />
    <Tabs.Screen name="ilan-ver" options={{ title: "İlan Ver", tabBarIcon: () => <Text style={{ color: "#102519", backgroundColor: "#22C55E", borderRadius: 10, paddingHorizontal: 9, fontSize: 22 }}>＋</Text> }} />
    <Tabs.Screen name="mesajlar" options={{ title: "Mesajlar", tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>▤</Text> }} />
    <Tabs.Screen name="hesabim" options={{ title: "Hesabım", tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>◎</Text> }} />
  </Tabs>;
}
