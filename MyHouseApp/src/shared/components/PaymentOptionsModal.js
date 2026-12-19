import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { LocalizedText as Text } from '../../localization/components.js';

export default function PaymentOptionsModal({
  visible,
  onCancel,
  onSubmit,
  isSubmitting = false,
  colors = {},
}) {
  const [selectedMethod, setSelectedMethod] = useState("");

  useEffect(() => {
    if (!visible) setSelectedMethod("");
  }, [visible]);

  const textColor = colors.text || "#111827";
  const mutedColor = colors.subText || "#64748b";
  const primaryColor = colors.primary || "#2563eb";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(15, 23, 42, 0.6)", justifyContent: "center", alignItems: "center", padding: 20 }}>
        <View style={{ width: "100%", maxWidth: 420, maxHeight: "90%", backgroundColor: colors.card || "#fff", borderRadius: 20, padding: 22 }}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={{ color: textColor, fontSize: 20, fontWeight: "800", textAlign: "center" }}>
              Make the payment to proceed
            </Text>
            <Text style={{ color: mutedColor, fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 18 }}>
              Choose how you would like to pay.
            </Text>
            <Text style={{ color: primaryColor, fontSize: 17, fontWeight: "900", textAlign: "center", marginBottom: 18 }}>
              Registration fees only: Rs 500 /-
            </Text>

            {[
              { value: "cash", label: "Pay by cash" },
              { value: "upi", label: "Pay by UPI" },
            ].map((option) => (
              <TouchableOpacity
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selectedMethod === option.value }}
                onPress={() => setSelectedMethod(option.value)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: selectedMethod === option.value ? primaryColor : colors.border || "#cbd5e1",
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 10,
                }}
              >
                <View style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 2,
                  borderColor: selectedMethod === option.value ? primaryColor : "#94a3b8",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                }}>
                  {selectedMethod === option.value && (
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: primaryColor }} />
                  )}
                </View>
                <Text style={{ color: textColor, fontSize: 15, fontWeight: "600" }}>{option.label}</Text>
              </TouchableOpacity>
            ))}

            {selectedMethod === "upi" && (
              <View style={{ alignItems: "center", marginTop: 8, marginBottom: 12 }}>
                <Image
                  source={{
                    uri: "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=HouseZone-UPI-DEMO-ONLY-NOT-A-REAL-PAYMENT",
                  }}
                  accessibilityLabel="Demo UPI QR code"
                  style={{ width: 190, height: 190, backgroundColor: "#fff" }}
                />
                <Text style={{ color: textColor, fontSize: 13, fontWeight: "700", textAlign: "center", marginTop: 10 }}>
                  Demo QR only — no real payment will be processed.
                </Text>
                <Text style={{ color: mutedColor, fontSize: 12, textAlign: "center", marginTop: 4 }}>
                  Tapping “I've paid” simulates payment for testing.
                </Text>
              </View>
            )}

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 14 }}>
              <TouchableOpacity
                onPress={onCancel}
                disabled={isSubmitting}
                style={{ flex: 1, marginRight: 8, minWidth: 0, borderWidth: 1, borderColor: colors.border || "#cbd5e1", borderRadius: 10, alignItems: "center", justifyContent: "center", paddingVertical: 13 }}
              >
                <Text style={{ color: textColor, fontWeight: "700" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onSubmit(selectedMethod)}
                disabled={isSubmitting || !selectedMethod}
                style={{ flex: 1, marginLeft: 8, minWidth: 0, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingVertical: 13, backgroundColor: primaryColor, opacity: !selectedMethod ? 0.5 : 1 }}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={{ color: "#ffffff", fontWeight: "700" }}>
                    {selectedMethod === "upi" ? "I've paid" : "Submit"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
