import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { approveListing } from "../../screens/admin/api";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

export default function AdminApprovalControl({ category, id, status, onApproved, compact = false }) {
  const [approving, setApproving] = useState(false);
  const isPending = status === "pending";

  const handleApprove = async () => {
    try {
      setApproving(true);
      await approveListing(category, id);
      await onApproved();
    } catch (error) {
      Alert.alert("Approval failed", error.message || "Please try again.");
    } finally {
      setApproving(false);
    }
  };

  if (compact) {
    if (!isPending) return null;

    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Approve listing"
        disabled={approving}
        onPress={handleApprove}
        style={{
          backgroundColor: approving ? "#94a3b8" : "#059669",
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
          {approving ? "Approving..." : "Approve"}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
      <Text style={{ color: isPending ? "#b45309" : "#047857", fontWeight: "700" }}>
        {isPending ? "Pending approval" : "Approved"}
      </Text>
      {isPending ? (
        <TouchableOpacity
          accessibilityRole="button"
          disabled={approving}
          onPress={handleApprove}
          style={{
            backgroundColor: approving ? "#94a3b8" : "#059669",
            paddingHorizontal: 16,
            paddingVertical: 9,
            borderRadius: 10,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>
            {approving ? "Approving..." : "Approve"}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
