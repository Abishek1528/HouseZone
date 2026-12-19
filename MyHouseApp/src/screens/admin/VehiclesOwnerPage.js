import React, { useEffect, useState, useRef } from "react";
import { View, FlatList, TouchableOpacity } from "react-native";
import AdminImageGallery from "../../shared/components/AdminImageGallery";
import { useNavigation, useRoute } from '@react-navigation/native';
import AdminPageHeader from "../../shared/components/AdminPageHeader";
import AdminApprovalControl from "../../shared/components/AdminApprovalControl";
import adminStyles from "../../styles/admin/adminStyles";
import residentialOwnerStyles from "../../styles/admin/residentialOwnerStyles";
import {
  useAdminFocusProperty,
  isAdminPropertyHighlighted,
  adminListScrollToIndexFailed,
} from "../../shared/admin/useAdminFocusProperty";
import ListingPaymentStatus from "../../shared/components/ListingPaymentStatus";
import { getAllVehiclesOwners } from "./api";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

export default function VehiclesOwnerPage() {
  const navigation = useNavigation();
  const route = useRoute();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedVehicles, setExpandedVehicles] = useState({});
  const listRef = useRef(null);

  useAdminFocusProperty(rows, setExpandedVehicles, "vehicleId", [], listRef);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getAllVehiclesOwners();
      if (Array.isArray(data)) {
        setRows(data);
      } else {
        console.warn('API returned non-array data:', data);
        setRows([]);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load vehicles owners. Please try again.");
      console.error("Error loading vehicles owners:", error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    
    return unsubscribe;
  }, [navigation]);

  const toggleVehicleDetails = (vehicleId) => {
    setExpandedVehicles(prev => ({
      ...prev,
      [vehicleId]: !prev[vehicleId]
    }));
  };

  const renderItem = ({ item }) => {
    const isExpanded = expandedVehicles[item.vehicleId];
    const highlighted = isAdminPropertyHighlighted(route, item, "vehicleId");

    return (
      <View style={[residentialOwnerStyles.ownerCard, highlighted && adminStyles.highlightCard]}>
        {/* Summary view */}
        <View style={residentialOwnerStyles.summaryContainer}>
          <View style={residentialOwnerStyles.summaryLeft}>
            <Text style={residentialOwnerStyles.ownerName}>{item.ownerName || "Unknown"}</Text>
            <Text style={residentialOwnerStyles.summaryText}>{item.name} ({item.type})</Text>
            <Text style={residentialOwnerStyles.summaryText}>AC: ₹{item.acChargePerDay || "N/A"}/day</Text>
            <ListingPaymentStatus paymentMethod={item.paymentMethod} paymentStatus={item.paymentStatus} />
          </View>
          {!isExpanded ? (
            <TouchableOpacity
              style={residentialOwnerStyles.viewMoreButton}
              onPress={() => toggleVehicleDetails(item.vehicleId)}
            >
              <Text style={residentialOwnerStyles.viewMoreText}>View More</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <AdminApprovalControl
          category="vehicles"
          id={item.ownerId}
          status={item.approvalStatus}
          onApproved={loadData}
        />
        
        {/* Detailed view (shown when expanded) */}
        {isExpanded && (
          <View style={residentialOwnerStyles.detailedContainer}>
            {/* Images Gallery */}
            {Array.isArray(item.images) && item.images.filter(img => typeof img === 'string' && img.trim() !== '').length > 0 && (
              <View style={residentialOwnerStyles.detailSection}>
                <Text style={residentialOwnerStyles.sectionTitle}>Images</Text>
                <AdminImageGallery images={item.images} />
              </View>
            )}
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Owner Information</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>ID:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.ownerId}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Name:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.ownerName || "Unknown"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Contact:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.contactNo || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Address:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.doorNo ? `${item.doorNo}, ` : ''}{item.street || ''}, {item.area || ''}, {item.city || ''} - {item.pincode || ''}</Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Vehicle Information</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Vehicle ID:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.vehicleId}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Type:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.type || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Name:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.name || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Model:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.model || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Fuel Type:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.fuelType || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Seat Capacity:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.seatCapacity || "N/A"}</Text>
              </Text>
            </View>

            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Rental Listing Price</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Rental Type:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.rentalType === "rental" ? "Rental" : item.rentalType === "lease" ? "Lease" : "N/A"}
                </Text>
              </Text>
              {item.rentalType === "rental" ? (
                <>
                  <Text style={residentialOwnerStyles.detailText}>
                    <Text style={residentialOwnerStyles.detailLabel}>Advance Amount:</Text>{" "}
                    <Text style={residentialOwnerStyles.detailValue}>₹{item.advanceAmount || "N/A"}</Text>
                  </Text>
                  <Text style={residentialOwnerStyles.detailText}>
                    <Text style={residentialOwnerStyles.detailLabel}>Monthly Rent:</Text>{" "}
                    <Text style={residentialOwnerStyles.detailValue}>₹{item.monthlyRent || "N/A"}</Text>
                  </Text>
                </>
              ) : item.rentalType === "lease" ? (
                <Text style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>Lease Amount:</Text>{" "}
                  <Text style={residentialOwnerStyles.detailValue}>₹{item.leaseAmount || "N/A"}</Text>
                </Text>
              ) : null}
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>AC Pricing</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Charge per Day:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.acChargePerDay || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Charge per KM:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.acChargePerKm || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Wait per Hour:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.acWaitPerHour || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Wait per Night:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.acWaitPerNight || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Fixed:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.acFixed ? "Yes" : "No"}</Text>
              </Text>
            </View>

            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Non-AC Pricing</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Charge per Day:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.nonAcChargePerDay || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Charge per KM:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.nonAcChargePerKm || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Wait per Hour:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.nonAcWaitPerHour || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Wait per Night:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.nonAcWaitPerNight || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Fixed:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.nonAcFixed ? "Yes" : "No"}</Text>
              </Text>
            </View>

            <View style={residentialOwnerStyles.collapseButtonRow}>
              <TouchableOpacity
                style={residentialOwnerStyles.collapseButton}
                onPress={() => toggleVehicleDetails(item.vehicleId)}
              >
                <Text style={residentialOwnerStyles.collapseButtonText}>View Less</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={residentialOwnerStyles.container}>
      <AdminPageHeader
        title="Vehicles Owners"
        subtitle={route.params?.propertyId ? "Showing vehicle from tenant submission" : "Manage vehicle owner listings"}
      />
      <View style={residentialOwnerStyles.contentContainer}>
        
        {loading ? (
          <View style={residentialOwnerStyles.loadingContainer}>
            <Text style={residentialOwnerStyles.loadingText}>Loading vehicles...</Text>
          </View>
        ) : rows.length === 0 ? (
          <View style={residentialOwnerStyles.noDataContainer}>
            <Text style={residentialOwnerStyles.noDataText}>No vehicles found</Text>
          </View>
        ) : (
            <FlatList
              ref={listRef}
              data={rows}
              renderItem={renderItem}
              keyExtractor={(item, index) => item?.vehicleId?.toString() || index.toString()}
              showsVerticalScrollIndicator={false}
              onScrollToIndexFailed={adminListScrollToIndexFailed(listRef)}
            />
        )}
      </View>
    </View>
  );
}
