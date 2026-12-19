import React, { useEffect, useState, useRef } from "react";
import { View, FlatList, TouchableOpacity, Modal, ScrollView } from "react-native";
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
import {
  getAllBusinessOwners,
  updateBusinessLocationDetails,
  getFormOptions,
  addFormOption,
  deleteFormOption,
} from "./api";
import OptionSelectField from "../../shared/components/OptionSelectField";
import { LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert } from '../../localization/components.js';

const isNotAvailable = (value) => String(value || "").trim().toLowerCase() === "n/a";

const isAmenityComplete = (name, distance) => {
  const amenityName = String(name || "").trim();
  if (!amenityName) return false;
  if (isNotAvailable(amenityName)) return true;
  return distance != null && String(distance).trim() !== "" &&
    Number.isFinite(Number(distance)) && Number(distance) >= 0;
};

const hasCompleteBusinessLocation = (owner) =>
  Number.isFinite(Number(owner.streetSize)) &&
  Number(owner.streetSize) > 0 &&
  isAmenityComplete(owner.nearbyBusStop, owner.nearbyBusStopDistance) &&
  isAmenityComplete(owner.nearbyBank, owner.nearbyBankDistance);

export default function BusinessOwnerPage() {
  const navigation = useNavigation();
  const route = useRoute();
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOwners, setExpandedOwners] = useState({});
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [updateFormData, setUpdateFormData] = useState({
    streetSizeBreadth: "",
    nearbyBusStop: "",
    busStopDistance: "",
    nearbyBank: "",
    bankDistance: "",
  });
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [activeOptionTab, setActiveOptionTab] = useState("area");
  const [newOptionName, setNewOptionName] = useState("");
  const [optionLists, setOptionLists] = useState({ area: [], busStop: [], bank: [] });
  const listRef = useRef(null);

  useAdminFocusProperty(owners, setExpandedOwners, "id", [], listRef);

  const loadOwners = async () => {
    try {
      setLoading(true);
      const data = await getAllBusinessOwners();
      console.log('Loaded business owners data:', data);
      if (Array.isArray(data)) {
        setOwners(data);
      } else {
        console.warn('API returned non-array data:', data);
        setOwners([]);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load business owners. Please try again.");
      console.error("Error loading business owners:", error);
      setOwners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwners();
    loadOptionLists();
    
    const unsubscribe = navigation.addListener('focus', () => {
      loadOwners();
    });
    
    return unsubscribe;
  }, [navigation]);

  const loadOptionLists = async () => {
    const entries = await Promise.all(
      ["area", "busStop", "bank"].map(async (optionType) => [
        optionType,
        await getFormOptions("business", optionType),
      ])
    );
    setOptionLists(Object.fromEntries(entries));
  };

  const handleAddOption = async () => {
    const name = newOptionName.trim();
    if (!name) {
      Alert.alert("Validation Error", "Please enter an option name.");
      return;
    }
    await addFormOption("business", activeOptionTab, name);
    setNewOptionName("");
    await loadOptionLists();
    Alert.alert("Success", "Option added. It will appear in owner and admin forms.");
  };

  const toggleOwnerDetails = (ownerId) => {
    setExpandedOwners(prev => ({
      ...prev,
      [ownerId]: !prev[ownerId]
    }));
  };

  const handleUpdateDetails = (owner) => {
    setSelectedOwner(owner);
    setUpdateFormData({
      streetSizeBreadth: owner.streetSize != null ? String(owner.streetSize) : "",
      nearbyBusStop: owner.nearbyBusStop || "",
      busStopDistance: owner.nearbyBusStopDistance != null ? String(owner.nearbyBusStopDistance) : "",
      nearbyBank: owner.nearbyBank || "",
      bankDistance: owner.nearbyBankDistance != null ? String(owner.nearbyBankDistance) : "",
    });
    setShowUpdateModal(true);
  };

  const handleCloseModal = () => {
    setShowUpdateModal(false);
    setSelectedOwner(null);
  };

  const handleInputChange = (field, value) => {
    setUpdateFormData((previous) => ({
      ...previous,
      [field]: value,
      ...(isNotAvailable(value) && field === "nearbyBusStop" ? { busStopDistance: "" } : {}),
      ...(isNotAvailable(value) && field === "nearbyBank" ? { bankDistance: "" } : {}),
    }));
  };

  const handleSubmitUpdate = async () => {
    const isValidDistance = (value) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

    if (!isValidDistance(updateFormData.streetSizeBreadth) || Number(updateFormData.streetSizeBreadth) <= 0) {
      Alert.alert("Validation Error", "Street size must be a positive number.");
      return;
    }
    if (!updateFormData.nearbyBusStop.trim()) {
      Alert.alert("Validation Error", "Enter a bus stop name or N/A.");
      return;
    }
    if (!isNotAvailable(updateFormData.nearbyBusStop) && !isValidDistance(updateFormData.busStopDistance)) {
      Alert.alert("Validation Error", "Enter a valid distance for the bus stop.");
      return;
    }
    if (!updateFormData.nearbyBank.trim()) {
      Alert.alert("Validation Error", "Enter a bank name or N/A.");
      return;
    }
    if (!isNotAvailable(updateFormData.nearbyBank) && !isValidDistance(updateFormData.bankDistance)) {
      Alert.alert("Validation Error", "Enter a valid distance for the bank.");
      return;
    }

    try {
      await updateBusinessLocationDetails({
        businessId: selectedOwner.id,
        ...updateFormData,
      });
      handleCloseModal();
      await loadOwners();
      Alert.alert("Success", "Business location details updated.");
    } catch (error) {
      console.error("Error updating business location details:", error);
      Alert.alert("Error", error.message || "Failed to update business location details.");
    }
  };

  const renderOwner = ({ item }) => {
    const isExpanded = expandedOwners[item.id];
    const highlighted = isAdminPropertyHighlighted(route, item, "id");
    const approvalDetailsComplete = hasCompleteBusinessLocation(item);
    const amount = item.leaseAmount ? `Lease: ₹${item.leaseAmount}` : `Rent: ₹${item.monthlyRent || 'N/A'}/month`;
    
    return (
      <View style={[residentialOwnerStyles.ownerCard, highlighted && adminStyles.highlightCard]}>
        {/* Summary view */}
        <View style={residentialOwnerStyles.summaryContainer}>
          <View style={residentialOwnerStyles.summaryLeft}>
            <Text style={residentialOwnerStyles.ownerName}>{item.ownerName || "Unknown"}</Text>
            <Text style={residentialOwnerStyles.summaryText}>Type: {item.propertyType || "N/A"}</Text>
            <Text style={residentialOwnerStyles.summaryText}>{amount}</Text>
            <ListingPaymentStatus paymentMethod={item.paymentMethod} paymentStatus={item.paymentStatus} />
          </View>
          {!isExpanded ? (
            <TouchableOpacity
              style={residentialOwnerStyles.viewMoreButton}
              onPress={() => toggleOwnerDetails(item.id)}
            >
              <Text style={residentialOwnerStyles.viewMoreText}>View More</Text>
            </TouchableOpacity>
          ) : null}
        </View>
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
                <Text style={residentialOwnerStyles.detailLabel}>ID:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.id}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Name:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.ownerName || "Unknown"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Contact:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.contactNo || "N/A"}</Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Address Information</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Area:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.area || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>City:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.city || "N/A"}</Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Property Details</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Property Type:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.propertyType || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Door Facing:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.doorFacing || "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Dimensions:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.areaLength || "N/A"} x {item.areaBreadth || "N/A"} ft</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Restroom:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.restroomAvailable == null ? "N/A" : (String(item.restroomAvailable) === "1" || item.restroomAvailable === true ? "Yes" : "No")}
                </Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>2-Wheeler Parking:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.parking2Wheeler == null ? "N/A" : (String(item.parking2Wheeler) === "1" || item.parking2Wheeler === true ? "Yes" : "No")}
                </Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>4-Wheeler Parking:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.parking4Wheeler == null ? "N/A" : (String(item.parking4Wheeler) === "1" || item.parking4Wheeler === true ? "Yes" : "No")}
                </Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Floor Number:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.floorNumber || "N/A"}</Text>
              </Text>
            </View>

            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Location & Nearby Amenities</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Street Size:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>{item.streetSize != null ? `${item.streetSize} ft` : "N/A"}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bus Stop:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.nearbyBusStop ? `${item.nearbyBusStop}${item.nearbyBusStopDistance != null ? ` - ${item.nearbyBusStopDistance} km` : ""}` : "N/A"}
                </Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bank:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.nearbyBank ? `${item.nearbyBank}${item.nearbyBankDistance != null ? ` - ${item.nearbyBankDistance} km` : ""}` : "N/A"}
                </Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Payment Information</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Rental Type:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.rentalType === 'rental' ? 'Rental' : item.rentalType === 'lease' ? 'Lease' : 'N/A'}
                </Text>
              </Text>
              {item.leaseAmount ? (
                <Text style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>Lease Amount:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.leaseAmount}</Text>
                </Text>
              ) : (
                <>
                  <Text style={residentialOwnerStyles.detailText}>
                    <Text style={residentialOwnerStyles.detailLabel}>Advance Amount:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.advanceAmount || 'N/A'}</Text>
                  </Text>
                  <Text style={residentialOwnerStyles.detailText}>
                    <Text style={residentialOwnerStyles.detailLabel}>Monthly Rent:</Text> <Text style={residentialOwnerStyles.detailValue}>₹{item.monthlyRent || 'N/A'}</Text>
                  </Text>
                </>
              )}
            </View>

            <View style={[residentialOwnerStyles.updateButtonContainer, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
              {approvalDetailsComplete && item.approvalStatus === "pending" ? (
                <AdminApprovalControl
                  compact
                  category="business"
                  id={item.id}
                  status={item.approvalStatus}
                  onApproved={loadOwners}
                />
              ) : null}
              <TouchableOpacity
                style={residentialOwnerStyles.updateButton}
                onPress={() => handleUpdateDetails(item)}
              >
                <Text style={residentialOwnerStyles.updateButtonText}>Update Location Details</Text>
              </TouchableOpacity>
            </View>

            <View style={residentialOwnerStyles.collapseButtonRow}>
              <TouchableOpacity
                style={residentialOwnerStyles.collapseButton}
                onPress={() => toggleOwnerDetails(item.id)}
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
        title="Business Owners"
        subtitle={route.params?.propertyId ? "Showing property from tenant submission" : "Manage commercial owner listings"}
      />
      <TouchableOpacity
        style={[residentialOwnerStyles.updateButton, { alignSelf: "flex-end", marginHorizontal: 16, marginBottom: 8 }]}
        onPress={() => { setShowOptionsModal(true); loadOptionLists(); }}
      >
        <Text style={residentialOwnerStyles.updateButtonText}>+ Add Area / Amenities</Text>
      </TouchableOpacity>
      <View style={residentialOwnerStyles.contentContainer}>
        
        {loading ? (
          <View style={residentialOwnerStyles.loadingContainer}>
            <Text style={residentialOwnerStyles.loadingText}>Loading business owners...</Text>
          </View>
        ) : owners.length === 0 ? (
          <View style={residentialOwnerStyles.noDataContainer}>
            <Text style={residentialOwnerStyles.noDataText}>No business owners found</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={owners}
            renderItem={renderOwner}
            keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
            showsVerticalScrollIndicator={false}
            onScrollToIndexFailed={adminListScrollToIndexFailed(listRef)}
          />
        )}
      </View>

      <Modal visible={showOptionsModal} animationType="slide" transparent onRequestClose={() => setShowOptionsModal(false)}>
        <View style={residentialOwnerStyles.modalOverlay}>
          <View style={residentialOwnerStyles.modalContainer}>
            <Text style={residentialOwnerStyles.modalTitle}>Manage Business Form Options</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {[["area", "Area"], ["busStop", "Bus Stop"], ["bank", "Bank"]].map(([type, label]) => (
                <TouchableOpacity
                  key={type}
                  style={[residentialOwnerStyles.modalCancelButton, activeOptionTab === type && { backgroundColor: "#2563eb" }]}
                  onPress={() => setActiveOptionTab(type)}
                >
                  <Text style={[residentialOwnerStyles.modalCancelButtonText, activeOptionTab === type && { color: "#fff" }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={residentialOwnerStyles.formInput} placeholder={`Enter new ${activeOptionTab} name`} value={newOptionName} onChangeText={setNewOptionName} />
            <TouchableOpacity style={[residentialOwnerStyles.modalSubmitButton, { marginTop: 10 }]} onPress={handleAddOption}>
              <Text style={residentialOwnerStyles.modalSubmitButtonText}>Add Option</Text>
            </TouchableOpacity>
            <ScrollView style={{ maxHeight: 280, marginTop: 12 }}>
              {(optionLists[activeOptionTab] || []).map((item) => (
                <View key={item.id} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 }}>
                  <Text style={residentialOwnerStyles.detailValue}>{item.name}</Text>
                  <TouchableOpacity onPress={() => Alert.alert("Delete Option", `Remove "${item.name}"?`, [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: async () => { await deleteFormOption("business", activeOptionTab, item.id); await loadOptionLists(); } },
                  ])}>
                    <Text style={{ color: "#dc2626", fontWeight: "700" }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={[residentialOwnerStyles.modalCancelButton, { marginTop: 12 }]} onPress={() => setShowOptionsModal(false)}>
              <Text style={residentialOwnerStyles.modalCancelButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showUpdateModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseModal}
      >
        <View style={residentialOwnerStyles.modalOverlay}>
          <View style={residentialOwnerStyles.modalContainer}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
              <Text style={residentialOwnerStyles.modalTitle}>Update Business Location</Text>
              {selectedOwner && (
                <Text style={residentialOwnerStyles.modalSubtitle}>
                  {selectedOwner.ownerName || "Business"} - ID: {selectedOwner.id}
                </Text>
              )}

              <View style={residentialOwnerStyles.formGroup}>
                <Text style={residentialOwnerStyles.formLabel}>Street Size (ft)</Text>
                <TextInput
                  style={residentialOwnerStyles.formInput}
                  placeholder="Enter street size"
                  keyboardType="numeric"
                  value={updateFormData.streetSizeBreadth}
                  onChangeText={(value) => handleInputChange("streetSizeBreadth", value)}
                />
              </View>

              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="Bus Stop"
                  options={optionLists.busStop.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbyBusStop}
                  onSelect={(value) => handleInputChange("nearbyBusStop", value)}
                  colors={{}}
                />
                {!isNotAvailable(updateFormData.nearbyBusStop) && updateFormData.nearbyBusStop ? (
                  <>
                    <Text style={[residentialOwnerStyles.formLabel, { marginTop: 10 }]}>Bus Stop Distance (km)</Text>
                    <TextInput style={residentialOwnerStyles.formInput} placeholder="Enter distance in km" keyboardType="numeric" value={updateFormData.busStopDistance} onChangeText={(value) => handleInputChange("busStopDistance", value)} />
                  </>
                ) : null}
              </View>

              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="Bank"
                  options={optionLists.bank.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbyBank}
                  onSelect={(value) => handleInputChange("nearbyBank", value)}
                  colors={{}}
                />
                {!isNotAvailable(updateFormData.nearbyBank) && updateFormData.nearbyBank ? (
                  <>
                    <Text style={[residentialOwnerStyles.formLabel, { marginTop: 10 }]}>Bank Distance (km)</Text>
                    <TextInput style={residentialOwnerStyles.formInput} placeholder="Enter distance in km" keyboardType="numeric" value={updateFormData.bankDistance} onChangeText={(value) => handleInputChange("bankDistance", value)} />
                  </>
                ) : null}
              </View>

              <View style={residentialOwnerStyles.modalButtonContainer}>
                <TouchableOpacity
                  style={residentialOwnerStyles.modalCancelButton}
                  onPress={handleCloseModal}
                >
                  <Text style={residentialOwnerStyles.modalCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={residentialOwnerStyles.modalSubmitButton}
                  onPress={handleSubmitUpdate}
                >
                  <Text style={residentialOwnerStyles.modalSubmitButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
