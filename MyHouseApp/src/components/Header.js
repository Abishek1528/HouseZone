import React, { useState } from "react";
import { Modal, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import headerStyles from "./styles/headerStyles";
import { useTheme } from "../context/ThemeContext";
import { LocalizedText as Text } from '../localization/components.js';

const menuItems = [
  { label: "Home", screen: "Home", icon: "home-outline" },
  { label: "My History", screen: "MyHistory", icon: "time-outline" },
  { label: "Settings", screen: "Settings", icon: "settings-outline" },
  { label: "Profile", screen: "Profile", icon: "person-outline" },
];

const routesWithoutHeader = new Set(["Dummy", "LoginPage", "SignupPage"]);
const routesWithBrandOnly = new Set(["Login", "Signup"]);
export default function Header({ navigation, route }) {
  const { colors } = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);

  const navigateTo = (screen) => {
    setMenuVisible(false);
    navigation.navigate(screen);
  };

  if (routesWithoutHeader.has(route?.name)) return null;

  if (routesWithBrandOnly.has(route?.name)) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={[headerStyles.safeArea, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        <View style={[headerStyles.header, headerStyles.authHeader]}>
          <Text style={[headerStyles.title, headerStyles.authTitle, { color: colors.text }]}>
            MyRentalApp
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <SafeAreaView
        edges={["top"]}
        style={[headerStyles.safeArea, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        <View style={headerStyles.header}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go to Home"
            onPress={() => navigateTo("Home")}
            style={headerStyles.iconButton}
          >
            <Ionicons name="home" size={27} color={colors.primary} />
          </TouchableOpacity>

          <View style={headerStyles.headerCenter}>
            <Text numberOfLines={1} style={[headerStyles.title, { color: colors.text }]}>
              MyRentalApp
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={() => setMenuVisible(true)}
            style={headerStyles.iconButton}
          >
            <Ionicons name="menu-outline" size={29} color={colors.text} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={headerStyles.menuOverlay}>
          <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
            <View style={headerStyles.menuBackdrop} />
          </TouchableWithoutFeedback>
          <SafeAreaView
            edges={["top", "bottom"]}
            style={[headerStyles.menuPanel, { backgroundColor: colors.card }]}
          >
            <View style={headerStyles.menuHeading}>
              <Text style={[headerStyles.menuTitle, { color: colors.text }]}>Menu</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                onPress={() => setMenuVisible(false)}
                style={headerStyles.closeButton}
              >
                <Ionicons name="close" size={26} color={colors.text} />
              </TouchableOpacity>
            </View>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.screen}
                accessibilityRole="button"
                onPress={() => navigateTo(item.screen)}
                style={[headerStyles.menuItem, { borderBottomColor: colors.border }]}
              >
                <Ionicons name={item.icon} size={22} color={colors.primary} />
                <Text style={[headerStyles.menuItemLabel, { color: colors.text }]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}
