import React, { useEffect, useState } from "react";
import { View, TouchableOpacity } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import adminStyles from "../../styles/admin/adminStyles";
import { LocalizedText as Text } from '../../localization/components.js';

const DetailRow = ({ label, value }) => (
  <View style={adminStyles.detailRow}>
    <Text style={adminStyles.detailLabel}>{label}</Text>
    <Text style={adminStyles.detailValue}>{value ?? "N/A"}</Text>
  </View>
);

const AdminTenantSubmissionCard = ({
  item,
  ownerCategory,
  propertySectionTitle = "Property Details",
  propertyFields = [],
}) => {
  const statusKey = `adminTenantDone:${ownerCategory}:${item?.tenantId ?? "unknown"}`;
  const [isDone, setIsDone] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(statusKey)
      .then((value) => {
        if (active) setIsDone(value === "done");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [statusKey]);

  const markDone = async () => {
    setIsDone(true);
    try {
      await AsyncStorage.setItem(statusKey, "done");
    } catch (error) {
      console.warn("[AdminTenantSubmissionCard] Could not save done status:", error);
    }
  };

  return (
    <View style={adminStyles.card}>
      {!expanded ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={adminStyles.cardTitle}>{item?.tenantName || "N/A"}</Text>
            <Text style={adminStyles.cardSubtitle}>Submission ID: {item?.tenantId ?? "N/A"}</Text>
            {item?.salary != null ? (
              <Text style={{ color: "#166534", fontWeight: "800", marginTop: 5 }}>
                Salary: ₹{item.salary}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={{
              backgroundColor: adminStyles.viewPropertyBtn.backgroundColor,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
            onPress={() => setExpanded(true)}
          >
            <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800" }}>View More</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={adminStyles.cardHeader}>
            <View style={adminStyles.cardHeaderLeft}>
              <Text style={adminStyles.cardTitle}>Tenant: {item?.tenantName || "N/A"}</Text>
              <Text style={adminStyles.cardSubtitle}>Submission ID: {item?.tenantId ?? "N/A"}</Text>
            </View>
          </View>

          <View style={adminStyles.cardSection}>
            <Text style={adminStyles.sectionTitle}>Tenant Details</Text>
            <DetailRow label="Job:" value={item?.job} />
            <DetailRow label="Salary:" value={item?.salary != null ? `₹${item.salary}` : null} />
            <DetailRow label="Native:" value={item?.nativePlace} />
            <DetailRow label="Address:" value={item?.currentAddress} />
            <DetailRow label="Contact:" value={item?.mobileNumber} />
            {item?.alternateNumber ? (
              <DetailRow label="Alt:" value={item.alternateNumber} />
            ) : null}
          </View>

          <View style={adminStyles.cardSection}>
            <Text style={adminStyles.sectionTitle}>{propertySectionTitle}</Text>
            {propertyFields.map((row) => (
              <DetailRow key={row.label} label={row.label} value={row.value} />
            ))}
            <DetailRow label="Owner Name:" value={item?.ownerName} />
            <DetailRow label="Owner Phone:" value={item?.ownerPhone || item?.ownerContact || item?.contactNo} />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
              <View
                style={{
                  backgroundColor: isDone ? "#dcfce7" : "#fef3c7",
                  borderColor: isDone ? "#16a34a" : "#d97706",
                  borderWidth: 1,
                  borderRadius: 14,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                }}
              >
                <Text style={{ color: isDone ? "#166534" : "#92400e", fontWeight: "800" }}>
                  {isDone ? "Done" : "Pending"}
                </Text>
              </View>
              <TouchableOpacity
                style={{
                  backgroundColor: isDone ? "#16a34a" : adminStyles.viewPropertyBtn.backgroundColor,
                  paddingVertical: 10,
                  paddingHorizontal: 22,
                  borderRadius: 14,
                }}
                onPress={markDone}
                disabled={isDone}
              >
                <Text style={{ color: "#fff", fontSize: 15, fontWeight: "800" }}>{isDone ? "Completed" : "Done"}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={{ backgroundColor: "#64748b", marginTop: 12, paddingVertical: 12, borderRadius: 12, alignItems: "center" }}
              onPress={() => setExpanded(false)}
            >
              <Text style={{ color: "#fff", fontSize: 14, fontWeight: "800" }}>View Less</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};

export default AdminTenantSubmissionCard;
