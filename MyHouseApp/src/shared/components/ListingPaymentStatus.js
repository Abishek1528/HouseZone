import React from "react";
import { View } from "react-native";
import { LocalizedText as Text } from '../../localization/components.js';

const ListingPaymentStatus = ({ paymentMethod, paymentStatus }) => {
  const isCash = paymentMethod === "cash";
  const isPaidUpi = paymentMethod === "upi" && paymentStatus === "paid";
  const label = isCash
    ? "Cash to be paid"
    : isPaidUpi
      ? "Paid using UPI (test)"
      : "Payment not recorded";
  const colors = isCash
    ? { background: "#fff7ed", border: "#fdba74", text: "#9a3412" }
    : isPaidUpi
      ? { background: "#dcfce7", border: "#86efac", text: "#166534" }
      : { background: "#f1f5f9", border: "#cbd5e1", text: "#475569" };

  return (
    <View
      accessibilityRole="text"
      style={{
        alignSelf: "flex-start",
        backgroundColor: colors.background,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
        marginTop: 4,
      }}
    >
      <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{label}</Text>
    </View>
  );
};

export default ListingPaymentStatus;