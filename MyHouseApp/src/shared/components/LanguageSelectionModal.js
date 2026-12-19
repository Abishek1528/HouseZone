import React, { useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { LocalizedText as Text, LocalizedAlert as Alert } from "../../localization/components.js";

const LanguageSelectionModal = ({ visible, onComplete }) => {
  const { changeLanguage } = useTheme();
  const [isChanging, setIsChanging] = useState(false);

  const selectLanguage = async (language) => {
    if (isChanging) return;
    setIsChanging(true);
    try {
      await changeLanguage(language);
      onComplete();
    } catch (error) {
      console.error("Unable to change app language:", error);
      Alert.alert("Unable to save language", "Please try again.");
    } finally {
      setIsChanging(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Select Language</Text>
          <Text style={styles.subtitle}>Choose your preferred language</Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.button, styles.englishButton]}
              onPress={() => selectLanguage("English")}
              disabled={isChanging}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>English</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.tamilButton]}
              onPress={() => selectLanguage("Tamil")}
              disabled={isChanging}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Tamil</Text>
            </TouchableOpacity>
          </View>

          {isChanging ? (
            <ActivityIndicator style={styles.loader} color="#1e3a5f" />
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.62)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#ffffff",
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  title: {
    color: "#1e3a5f",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: "#64748b",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    textAlign: "center",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    minHeight: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  englishButton: {
    backgroundColor: "#1e3a5f",
  },
  tamilButton: {
    backgroundColor: "#2563eb",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  loader: {
    marginTop: 18,
  },
});

export default LanguageSelectionModal;
