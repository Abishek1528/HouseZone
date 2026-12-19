import React, { useCallback, useEffect, useState } from "react";
import { View, TouchableOpacity, ScrollView } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import adminStyles from "../../styles/admin/adminStyles";
import AdminPageHeader from "../../shared/components/AdminPageHeader";
import { getPendingListingCounts, getTenantApplicationCounts } from "./api";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

export default function AdminDashboard() {
  const navigation = useNavigation();
  const [pendingCounts, setPendingCounts] = useState({});
  const [tenantCounts, setTenantCounts] = useState({});
  const [viewedTenantCounts, setViewedTenantCounts] = useState({});

  const loadPendingCounts = useCallback(async () => {
    try {
      const [listings, tenants] = await Promise.all([
        getPendingListingCounts(),
        getTenantApplicationCounts(),
      ]);
      setPendingCounts(listings);
      setTenantCounts(tenants);
    } catch (error) {
      console.error("Error loading pending listing counts:", error);
      Alert.alert("Error", "Could not load pending submission counts.");
    }
  }, []);

  useEffect(() => {
    loadPendingCounts();
    const unsubscribe = navigation.addListener("focus", loadPendingCounts);
    return unsubscribe;
  }, [navigation, loadPendingCounts]);

  const buttons = [
    { label: "Signup", target: "SignupPage" },
    { label: "Login", target: "LoginPage" },
    { label: "Residential Owner", target: "ResidentialOwnerPage", category: "residential" },
    { label: "Residential Tenant", target: "ResidentialTenantPage", tenantCategory: "residential" },
    { label: "Business Owner", target: "BusinessOwnerPage", category: "business" },
    { label: "Business Tenant", target: "BusinessTenantPage", tenantCategory: "business" },
    { label: "Vehicles Owner", target: "VehiclesOwnerPage", category: "vehicles" },
    { label: "Vehicles Tenant", target: "VehiclesTenantPage", tenantCategory: "vehicles" },
    { label: "Machinery Owner", target: "MachineryOwnerPage", category: "machinery" },
    { label: "Machinery Tenant", target: "MachineryTenantPage", tenantCategory: "machinery" },
    { label: "Job Giver", target: "JobGiverAdminPage", category: "jobgiver" },
    { label: "Job Seeker", target: "JobSeekerAdminPage" },
  ];

  const navigateToButton = (button) => {
    if (button.tenantCategory) {
      setViewedTenantCounts((counts) => ({
        ...counts,
        [button.tenantCategory]: Number(tenantCounts[button.tenantCategory]) || 0,
      }));
    }
    navigation.navigate(button.target);
  };

  return (
    <View style={adminStyles.screen}>
      <AdminPageHeader
        title="Admin Dashboard"
        subtitle="Manage owners, tenants, and signups"
      />
      <ScrollView
        style={{ flex: 1, width: "100%" }}
        contentContainerStyle={adminStyles.dashboardScrollCentered}
        showsVerticalScrollIndicator={false}
      >
        <View style={adminStyles.buttonsGrid}>
          {buttons.map((button) => (
            <TouchableOpacity
              key={button.target}
              style={adminStyles.dashboardButton}
              onPress={() => navigateToButton(button)}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
                <Text style={adminStyles.btnText}>{button.label}</Text>
                {button.category && Number(pendingCounts[button.category]) > 0 ? (
                  <View style={{
                    marginLeft: 8,
                    minWidth: 24,
                    height: 24,
                    borderRadius: 12,
                    paddingHorizontal: 5,
                    backgroundColor: "#dc2626",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>
                    <Ionicons name="notifications" size={13} color="#fff" />
                    <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700", marginLeft: 3 }}>
                      {pendingCounts[button.category]}
                    </Text>
                  </View>
                ) : null}
                {button.tenantCategory &&
                Number(tenantCounts[button.tenantCategory]) - Number(viewedTenantCounts[button.tenantCategory] || 0) > 0 ? (
                  <View style={{
                    marginLeft: 8,
                    minWidth: 24,
                    height: 24,
                    borderRadius: 12,
                    paddingHorizontal: 5,
                    backgroundColor: "#dc2626",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>
                    <Ionicons name="notifications" size={13} color="#fff" />
                    <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700", marginLeft: 3 }}>
                      {Number(tenantCounts[button.tenantCategory]) - Number(viewedTenantCounts[button.tenantCategory] || 0)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={adminStyles.logoutButton} onPress={() => navigation.navigate("Dummy")}>
          <Text style={adminStyles.btnText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
