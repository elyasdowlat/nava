/**
 * Tab navigation — خانه، جستجو، کتابخانه، پروفایل.
 */
import { Tabs } from "expo-router";
import { colors } from "@/lib/theme";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 56,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.fgMuted,
        tabBarLabelStyle: {
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "خانه",
          tabBarIcon: ({ color }) => <TabIcon text="" color={color} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "جستجو",
          tabBarIcon: ({ color }) => <TabIcon text="" color={color} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "کتابخانه",
          tabBarIcon: ({ color }) => <TabIcon text="" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "من",
          tabBarIcon: ({ color }) => <TabIcon text="" color={color} />,
        }}
      />
    </Tabs>
  );
}

function TabIcon({ text, color }: { text: string; color: string }) {
  // استفاده از Text به‌عنوان icon placeholder — در فاز بعدی با vector-icons جایگزین می‌شود
  return null;
}
