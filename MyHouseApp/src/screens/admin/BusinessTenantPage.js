import React, { useState, useEffect } from "react";
import { View, ScrollView, ActivityIndicator } from "react-native";
import adminStyles, { ADMIN_COLORS } from "../../styles/admin/adminStyles";
import AdminPageHeader from "../../shared/components/AdminPageHeader";
import AdminTenantSubmissionCard from "../../shared/components/AdminTenantSubmissionCard";
import { getBusinessTenantsWithProperties } from "./api";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

export default function BusinessTenantPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const result = await getBusinessTenantsWithProperties();
      setData(result || []);
    } catch (error) {
      console.error("Error fetching business tenant data:", error);
      Alert.alert("Error", "Failed to fetch business tenant and property details");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={adminStyles.screen}>
      <AdminPageHeader
        title="Business Tenants"
        subtitle="Review tenant submissions and owner contact details"
      />
      <ScrollView style={adminStyles.body} contentContainerStyle={adminStyles.scrollContent}>
        {loading ? (
          <View style={adminStyles.loadingWrap}>
            <ActivityIndicator size="large" color={ADMIN_COLORS.primary} />
          </View>
        ) : !Array.isArray(data) || data.length === 0 ? (
          <Text style={adminStyles.noDataText}>No business tenant submissions found</Text>
        ) : (
          data.map((item) => (
            <AdminTenantSubmissionCard
              key={item?.tenantId ?? Math.random()}
              item={item}
              ownerCategory="business"
              propertySectionTitle="Business Property"
              propertyFields={[
                { label: "Property ID:", value: item?.propertyId },
                { label: "Type:", value: item?.propertyType },
                {
                  label: "Address:",
                  value: [item?.doorNo, item?.street, item?.area, item?.city].filter(Boolean).join(", ") || "N/A",
                },
                { label: "Facing:", value: item?.facingDirection },
                { label: "Rent:", value: item?.rent != null ? `₹${item.rent}` : "N/A" },
              ]}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
