import React, { useState, useEffect, useRef } from "react";
import { View, FlatList, TouchableOpacity, Modal, ScrollView } from "react-native";
import AdminImageGallery from "../../shared/components/AdminImageGallery";
import { useNavigation, useRoute } from '@react-navigation/native';
import AdminPageHeader from "../../shared/components/AdminPageHeader";
import AdminApprovalControl from "../../shared/components/AdminApprovalControl";
import adminStyles from "../../styles/admin/adminStyles";
import {
  useAdminFocusProperty,
  isAdminPropertyHighlighted,
  adminListScrollToIndexFailed,
} from "../../shared/admin/useAdminFocusProperty";
import OptionSelectField from "../../shared/components/OptionSelectField";
import ListingPaymentStatus from "../../shared/components/ListingPaymentStatus";
import { useTheme } from "../../context/ThemeContext";
import residentialOwnerStyles from "../../styles/admin/residentialOwnerStyles";
import { LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert } from '../../localization/components.js';
import {
  getAllResidentialOwners,
  getFormOptions,
  addFormOption,
  deleteFormOption,
} from "./api";

const BUS_STOP_OPTIONS = [
  { label: "Vandigate", value: "Vandigate" },
  { label: "Main Busstand", value: "Main Busstand" },
  { label: "Kanjithotimunai", value: "Kanjithotimunai" },
  { label: "Depo", value: "Depo" },
  { label: "South Car Street", value: "South Car Street" },
  { label: "N/A", value: "N/A" },
];

const SCHOOL_OPTIONS = [
  { label: "Kamraj Matric", value: "Kamraj Matric" },
  { label: "Kamraj CBSE", value: "Kamraj CBSE" },
  { label: "Raghavendra CBSE", value: "Raghavendra CBSE" },
  { label: "Edison", value: "Edison" },
  { label: "Oxford", value: "Oxford" },
  { label: "Kamraj Main", value: "Kamraj Main" },
  { label: "Venus Matric", value: "Venus Matric" },
  { label: "N/A", value: "N/A" },
];

const SHOPPING_MALL_OPTIONS = [
  { label: "National", value: "National" },
  { label: "Noothanam", value: "Noothanam" },
  { label: "Metro Hyper Mall", value: "Metro Hyper Mall" },
  { label: "VK Mart", value: "VK Mart" },
  { label: "Asian", value: "Asian" },
  { label: "N/A", value: "N/A" },
];

const BANK_OPTIONS = [
  { label: "Indian", value: "Indian" },
  { label: "HDFC", value: "HDFC" },
  { label: "Canara", value: "Canara" },
  { label: "Central", value: "Central" },
  { label: "SBI", value: "SBI" },
  { label: "N/A", value: "N/A" },
];

const isNotAvailable = (value) => String(value || "").trim().toLowerCase() === "n/a";

const formatFourWheelerParking = (value) => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (["no", "false", "0"].includes(normalized)) return "No";
  if (["yes", "true", "1", "2", "2+"].includes(normalized)) return "Yes";
  return "N/A";
};

const isAmenityComplete = (name, distance) => {
  const amenityName = String(name || "").trim();
  if (!amenityName) return false;
  if (isNotAvailable(amenityName)) return true;
  return distance != null && String(distance).trim() !== "" &&
    Number.isFinite(Number(distance)) && Number(distance) >= 0;
};

const hasSavedConditions = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
};

const hasCompleteResidentialLocation = (owner) =>
  Number.isFinite(Number(owner.streetSize)) &&
  Number(owner.streetSize) > 0 &&
  isAmenityComplete(owner.nearbyBusStop, owner.nearbyBusStopDistance) &&
  isAmenityComplete(owner.nearbySchool, owner.nearbySchoolDistance) &&
  isAmenityComplete(owner.nearbyShoppingMall, owner.nearbyShoppingMallDistance) &&
  isAmenityComplete(owner.nearbyBank, owner.nearbyBankDistance);

export default function ResidentialOwnerPage() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOwners, setExpandedOwners] = useState({});
  const listRef = useRef(null);

  useAdminFocusProperty(owners, setExpandedOwners, "id", [], listRef);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [updateFormData, setUpdateFormData] = useState({
    streetSizeBreadth: '',
    nearbyBusStop: '',
    busStopDistance: '',
    nearbySchool: '',
    schoolDistance: '',
    nearbyShoppingMall: '',
    shoppingMallDistance: '',
    nearbyBank: '',
    bankDistance: ''
  });
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [activeOptionTab, setActiveOptionTab] = useState("area");
  const [newOptionName, setNewOptionName] = useState("");
  const [optionLists, setOptionLists] = useState({
    area: [],
    busStop: [],
    school: [],
    shoppingMall: [],
    bank: [],
  });

  useEffect(() => {
    loadOwners();
    loadOptionLists();
    
    // Add a focus listener to reload data when returning to this screen
    const unsubscribe = navigation.addListener('focus', () => {
      loadOwners();
    });
    
    return unsubscribe;
  }, [navigation]);

  const loadOptionLists = async () => {
    try {
      const entries = await Promise.all(
        ["area", "busStop", "school", "shoppingMall", "bank"].map(async (optionType) => [
          optionType,
          await getFormOptions("residential", optionType),
        ])
      );
      setOptionLists(Object.fromEntries(entries));
    } catch (error) {
      console.error("Error loading residential form options:", error);
    }
  };

  const handleAddOption = async () => {
    const name = newOptionName.trim();
    if (!name) {
      Alert.alert("Validation Error", `Please enter a ${activeOptionTab === "area" ? "area" : activeOptionTab} name.`);
      return;
    }
    try {
      await addFormOption("residential", activeOptionTab, name);
      setNewOptionName("");
      await loadOptionLists();
      Alert.alert("Success", "Option added. It will appear in owner and admin forms.");
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to add option");
    }
  };

  const handleDeleteOption = (item) => {
    Alert.alert("Delete Option", `Remove "${item.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteFormOption("residential", activeOptionTab, item.id);
          await loadOptionLists();
        },
      },
    ]);
  };

  const loadOwners = async () => {
    try {
      setLoading(true);
      const data = await getAllResidentialOwners();
      console.log('Loaded residential owners data:', data);
      if (Array.isArray(data)) {
        setOwners(data);
      } else {
        console.warn('API returned non-array data:', data);
        setOwners([]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load residential owners. Please try again.');
      console.error('Error loading owners:', error);
      setOwners([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleOwnerDetails = (ownerId) => {
    setExpandedOwners(prev => ({
      ...prev,
      [ownerId]: !prev[ownerId]
    }));
  };

  const handleUpdateDetails = (item) => {
    setSelectedOwner(item);
    setUpdateFormData({
      streetSizeBreadth: item.streetSize != null ? item.streetSize.toString() : '',
      nearbyBusStop: item.nearbyBusStop || '',
      busStopDistance: item.nearbyBusStopDistance != null ? item.nearbyBusStopDistance.toString() : '',
      nearbySchool: item.nearbySchool || '',
      schoolDistance: item.nearbySchoolDistance != null ? item.nearbySchoolDistance.toString() : '',
      nearbyShoppingMall: item.nearbyShoppingMall || '',
      shoppingMallDistance: item.nearbyShoppingMallDistance != null ? item.nearbyShoppingMallDistance.toString() : '',
      nearbyBank: item.nearbyBank || '',
      bankDistance: item.nearbyBankDistance != null ? item.nearbyBankDistance.toString() : ''
    });
    setShowUpdateModal(true);
  };

  const handleCloseModal = () => {
    setShowUpdateModal(false);
    setSelectedOwner(null);
    setUpdateFormData({
      streetSizeBreadth: '',
      nearbyBusStop: '',
      busStopDistance: '',
      nearbySchool: '',
      schoolDistance: '',
      nearbyShoppingMall: '',
      shoppingMallDistance: '',
      nearbyBank: '',
      bankDistance: ''
    });
  };

  const handleInputChange = (field, value) => {
    const distanceFields = {
      nearbyBusStop: 'busStopDistance',
      nearbySchool: 'schoolDistance',
      nearbyShoppingMall: 'shoppingMallDistance',
      nearbyBank: 'bankDistance',
    };
    setUpdateFormData((previous) => ({
      ...previous,
      [field]: value,
      ...(isNotAvailable(value) && distanceFields[field] ? { [distanceFields[field]]: '' } : {}),
    }));
  };

  const handleSubmitUpdate = async () => {
    // Helper to validate numeric strings
    const isValidNumber = (val) => {
      if (!val || val.toString().trim() === '') return false;
      const num = parseFloat(val);
      return !isNaN(num) && num >= 0;
    };

    // Validate form
    if (!isValidNumber(updateFormData.streetSizeBreadth) || Number(updateFormData.streetSizeBreadth) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid street size width (positive number)');
      return;
    }

    const amenityFields = [
      ['nearbyBusStop', 'busStopDistance', 'Bus stop'],
      ['nearbySchool', 'schoolDistance', 'School'],
      ['nearbyShoppingMall', 'shoppingMallDistance', 'Shopping mall'],
      ['nearbyBank', 'bankDistance', 'Bank'],
    ];
    for (const [nameField, distanceField, label] of amenityFields) {
      if (!String(updateFormData[nameField] || '').trim()) {
        Alert.alert('Validation Error', `Please select ${label} or N/A.`);
        return;
      }
      if (!isNotAvailable(updateFormData[nameField]) && !isValidNumber(updateFormData[distanceField])) {
        Alert.alert('Validation Error', `Please enter a valid distance for the selected ${label.toLowerCase()}`);
        return;
      }
    }
    
    // Navigate to the conditions page with the form data
    handleCloseModal();
    
    // Navigate to the conditions page with the owner data and form data
    navigation.navigate('ConditionsPage', { 
      ownerData: selectedOwner, 
      formData: updateFormData,
      refreshOwners: loadOwners  // Pass the refresh function
    });
  }
  
  // Helper function to render conditions based on selected condition numbers
  const renderConditions = (conditionNumbers) => {
    if (!conditionNumbers) {
      return (
        <Text style={residentialOwnerStyles.detailValue}>No conditions specified</Text>
      );
    }
    
    let parsedConditionNumbers = [];
    
    try {
      if (Array.isArray(conditionNumbers)) {
        parsedConditionNumbers = conditionNumbers;
      } else if (typeof conditionNumbers === 'string') {
        // Try to parse as JSON first
        if (conditionNumbers.startsWith('[') || conditionNumbers.startsWith('{')) {
          const parsed = JSON.parse(conditionNumbers);
          parsedConditionNumbers = Array.isArray(parsed) ? parsed : [parsed];
        } else if (conditionNumbers.includes(',')) {
          // If it's a comma-separated string
          parsedConditionNumbers = conditionNumbers.split(',').map(n => n.trim()).filter(n => n !== '');
        } else if (conditionNumbers.trim() !== '') {
          // Single value string
          parsedConditionNumbers = [conditionNumbers.trim()];
        }
      } else if (typeof conditionNumbers === 'number') {
        parsedConditionNumbers = [conditionNumbers];
      }
    } catch (error) {
      console.error('Error parsing condition numbers:', error, 'Value:', conditionNumbers);
      return (
        <Text style={residentialOwnerStyles.detailValue}>Error loading conditions</Text>
      );
    }
    
    // Array of predefined conditions corresponding to numbers 1-6
    const predefinedConditions = [
      'No structural changes without owner’s permission.',
      'Water and electricity bills must be paid by the tenant.',
      'Advance/deposit amount is non-refundable.',
      'No damage to property, repair costs will be deducted from the deposit.',
      'Pets are not allowed on the premises.',
      'Only Vegetarian.'
    ];
    
    // Filter and map to condition text
    const validConditions = parsedConditionNumbers
      .map(num => parseInt(num))
      .filter(num => !isNaN(num) && num >= 1 && num <= predefinedConditions.length)
      .map(num => predefinedConditions[num - 1]);
    
    if (validConditions.length === 0) {
      return (
        <Text style={residentialOwnerStyles.detailValue}>No conditions specified</Text>
      );
    }
    
    // Render each selected condition
    return validConditions.map((conditionText, index) => (
      <Text key={index} style={residentialOwnerStyles.conditionText}>{conditionText}</Text>
    ));
  };

  const renderOwner = ({ item }) => {
    const isExpanded = expandedOwners[item.id];
    const highlighted = isAdminPropertyHighlighted(route, item, "id");
    const approvalDetailsComplete =
      hasCompleteResidentialLocation(item) && hasSavedConditions(item.conditionNumbers);

    return (
      <View style={[residentialOwnerStyles.ownerCard, highlighted && adminStyles.highlightCard]}>
        {/* Summary view */}
        <View style={residentialOwnerStyles.summaryContainer}>
          <View style={residentialOwnerStyles.summaryLeft}>
            <Text style={residentialOwnerStyles.ownerName}>{item.ownerName}</Text>
            <Text style={residentialOwnerStyles.summaryText}>{item.numberOfBedrooms ? `${item.numberOfBedrooms} BHK` : 'N/A BHK'}</Text>
            <Text style={residentialOwnerStyles.summaryText}>Rent: ₹{item.monthlyRent || 'N/A'}/month</Text>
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
                <Text style={residentialOwnerStyles.detailLabel}>Name:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.ownerName}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Contact:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.contactNo}</Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Address Information</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Door No:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.doorNo}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Street:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.street}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Area:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.area}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>City:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.city}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Pincode:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.pincode}</Text>
              </Text>
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Property Details</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Facing Direction:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.facingDirection || 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Hall Dimensions:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.hallLength || 'N/A'} x {item.hallBreadth || 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Kitchen Dimensions:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.kitchenLength || 'N/A'} x {item.kitchenBreadth || 'N/A'}</Text>
              </Text>
              {(item.bedroomSizes || []).map((bedroom, index) => (
                <Text key={`${item.id}-bedroom-${bedroom.bedroomNumber || index + 1}`} style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>
                    Bedroom {bedroom.bedroomNumber || index + 1} Dimensions:
                  </Text>{" "}
                  <Text style={residentialOwnerStyles.detailValue}>
                    {bedroom.length ?? 'N/A'} x {bedroom.breadth ?? 'N/A'} ft
                  </Text>
                </Text>
              ))}
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Number of Bathrooms:</Text> <Text style={residentialOwnerStyles.detailValue}>{item.numberOfBathrooms || 'N/A'}</Text>
              </Text>
              {item.numberOfBathrooms && !isNaN(parseInt(item.numberOfBathrooms)) && parseInt(item.numberOfBathrooms) >= 1 && (
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bathroom 1:</Text> <Text style={residentialOwnerStyles.detailValue}>
                  {(item.bathroom1Access && item.bathroom1Type) ? `${item.bathroom1Access} - ${item.bathroom1Type}` : 
                   (item.bathroom1Access ? item.bathroom1Access : 
                   (item.bathroom1Type || 'N/A'))}
                </Text>
              </Text>
              )}
              {item.numberOfBathrooms && !isNaN(parseInt(item.numberOfBathrooms)) && parseInt(item.numberOfBathrooms) >= 2 && (
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bathroom 2:</Text> <Text style={residentialOwnerStyles.detailValue}>
                  {(item.bathroom2Access && item.bathroom2Type) ? `${item.bathroom2Access} - ${item.bathroom2Type}` : 
                   (item.bathroom2Access ? item.bathroom2Access : 
                   (item.bathroom2Type || 'N/A'))}
                </Text>
              </Text>
              )}
              {item.numberOfBathrooms && !isNaN(parseInt(item.numberOfBathrooms)) && parseInt(item.numberOfBathrooms) >= 3 && (
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bathroom 3:</Text> <Text style={residentialOwnerStyles.detailValue}>
                  {(item.bathroom3Access && item.bathroom3Type) ? `${item.bathroom3Access} - ${item.bathroom3Type}` : 
                   (item.bathroom3Access ? item.bathroom3Access : 
                   (item.bathroom3Type || 'N/A'))}
                </Text>
              </Text>
              )}
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Floor Number:</Text>{" "}
                <Text style={residentialOwnerStyles.detailValue}>
                  {item.floorNumber != null && Number(item.floorNumber) === 0 ? 'Ground Floor' : item.floorNumber || 'N/A'}
                </Text>
              </Text>
              {item.parking2Wheeler !== undefined && (
                <Text style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>Parking (2-Wheeler):</Text>{" "}
                  <Text style={residentialOwnerStyles.detailValue}>
                    {String(item.parking2Wheeler) === '0' ? 'No' : String(item.parking2Wheeler) === '1' ? '1' : item.parking2Wheeler}
                  </Text>
                </Text>
              )}
              {item.parking4Wheeler !== undefined && (
                <Text style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>Parking (4-Wheeler):</Text>{" "}
                  <Text style={residentialOwnerStyles.detailValue}>
                    {formatFourWheelerParking(item.parking4Wheeler)}
                  </Text>
                </Text>
              )}
            </View>
            
            {/* Location & Nearby Amenities Section (similar to tenant page) */}
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Location & Nearby Amenities</Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Street Size:</Text> <Text style={residentialOwnerStyles.detailValue}>{item?.streetSize ? `${item.streetSize} ft` : 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bus Stop:</Text> <Text style={residentialOwnerStyles.detailValue}>{item?.nearbyBusStop ? `${item.nearbyBusStop}${item?.nearbyBusStopDistance ? ` - ${item.nearbyBusStopDistance} km` : ''}` : 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>School:</Text> <Text style={residentialOwnerStyles.detailValue}>{item?.nearbySchool ? `${item.nearbySchool}${item?.nearbySchoolDistance ? ` - ${item.nearbySchoolDistance} km` : ''}` : 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Shopping Mall:</Text> <Text style={residentialOwnerStyles.detailValue}>{item?.nearbyShoppingMall ? `${item.nearbyShoppingMall}${item?.nearbyShoppingMallDistance ? ` - ${item.nearbyShoppingMallDistance} km` : ''}` : 'N/A'}</Text>
              </Text>
              <Text style={residentialOwnerStyles.detailText}>
                <Text style={residentialOwnerStyles.detailLabel}>Bank:</Text> <Text style={residentialOwnerStyles.detailValue}>{item?.nearbyBank ? `${item.nearbyBank}${item?.nearbyBankDistance ? ` - ${item.nearbyBankDistance} km` : ''}` : 'N/A'}</Text>
              </Text>
            </View>
            
            {/* Conditions Section */}
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Property Conditions</Text>
              {renderConditions(item?.conditionNumbers)}
            </View>
            
            <View style={residentialOwnerStyles.detailSection}>
              <Text style={residentialOwnerStyles.sectionTitle}>Payment Information</Text>
              
              {/* Display lease amount if available, otherwise show advance and monthly rent */}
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
              <View style={{ marginTop: 6 }}>
                <Text style={residentialOwnerStyles.detailText}>
                  <Text style={residentialOwnerStyles.detailLabel}>Listing Fee Payment:</Text>
                </Text>
                <ListingPaymentStatus paymentMethod={item.paymentMethod} paymentStatus={item.paymentStatus} />
              </View>
            </View>
            
            {/* Update Details Button */}
            <View style={[residentialOwnerStyles.updateButtonContainer, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              {approvalDetailsComplete && item.approvalStatus === 'pending' ? (
                <AdminApprovalControl
                  compact
                  category="residential"
                  id={item.id}
                  status={item.approvalStatus}
                  onApproved={loadOwners}
                />
              ) : null}
              <TouchableOpacity 
                style={residentialOwnerStyles.updateButton}
                onPress={() => handleUpdateDetails(item)}
              >
                <Text style={residentialOwnerStyles.updateButtonText}>Update Details</Text>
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
        title="Residential Owners"
        subtitle={route.params?.propertyId ? "Showing property from tenant submission" : "Manage owner listings and amenities"}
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
            <Text style={residentialOwnerStyles.loadingText}>Loading residential owners...</Text>
          </View>
        ) : owners.length === 0 ? (
          <View style={residentialOwnerStyles.noDataContainer}>
            <Text style={residentialOwnerStyles.noDataText}>No residential owners found</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            style={{ flex: 1 }}
            data={owners}
            renderItem={renderOwner}
            keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
            showsVerticalScrollIndicator={false}
            onScrollToIndexFailed={adminListScrollToIndexFailed(listRef)}
          />
        )}
      </View>

      <Modal
        visible={showOptionsModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowOptionsModal(false)}
      >
        <View style={residentialOwnerStyles.modalOverlay}>
          <View style={residentialOwnerStyles.modalContainer}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <Text style={[residentialOwnerStyles.modalTitle, { marginBottom: 0, textAlign: "left", flex: 1 }]}>
                Manage Residential Form Options
              </Text>
              <TouchableOpacity
                onPress={() => setShowOptionsModal(false)}
                style={{ width: 34, height: 34, alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontSize: 28, lineHeight: 30, color: "#64748b" }}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {[
                ["area", "Area"],
                ["busStop", "Bus Stop"],
                ["school", "School"],
                ["shoppingMall", "Shopping Mall"],
                ["bank", "Bank"],
              ].map(([type, label]) => (
                <TouchableOpacity
                  key={type}
                  style={{
                    flexBasis: "31%",
                    flexGrow: 1,
                    paddingHorizontal: 8,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: activeOptionTab === type ? "#2563eb" : "#64748b",
                    alignItems: "center",
                  }}
                  onPress={() => setActiveOptionTab(type)}
                >
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {(() => {
              const activeLabel = {
                area: "Area",
                busStop: "Bus Stop",
                school: "School",
                shoppingMall: "Shopping Mall",
                bank: "Bank",
              }[activeOptionTab] || "Option";
              return (
                <>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#1f2937", marginBottom: 8 }}>
                    Add New {activeLabel}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <TextInput
                      style={[residentialOwnerStyles.formInput, { flex: 1 }]}
                      placeholder={`Enter new ${activeLabel.toLowerCase()}`}
                      placeholderTextColor="#9ca3af"
                      value={newOptionName}
                      onChangeText={setNewOptionName}
                    />
                    <TouchableOpacity
                      style={{ backgroundColor: "#16a34a", height: 48, minWidth: 74, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
                      onPress={handleAddOption}
                    >
                      <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>Add</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#1f2937", marginTop: 16, marginBottom: 8 }}>
                    Existing {activeLabel}s:
                  </Text>
                </>
              );
            })()}

            <View style={{ maxHeight: 260, flexDirection: "row", flexWrap: "wrap" }}>
              {(optionLists[activeOptionTab] || []).map((item) => (
                <View
                  key={item.id}
                  style={{
                    flexDirection: "row",
                    alignSelf: "flex-start",
                    alignItems: "center",
                    marginRight: 8,
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: "#bfdbfe",
                    backgroundColor: "#eff6ff",
                    borderRadius: 999,
                    paddingVertical: 8,
                    paddingLeft: 12,
                    paddingRight: 8,
                  }}
                >
                  <Text style={{ color: "#1d4ed8", fontWeight: "800", marginRight: 6 }}>{item.name}</Text>
                  <TouchableOpacity
                    onPress={() => handleDeleteOption(item)}
                    style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}
                  >
                    <Text style={{ color: "#ef4444", fontSize: 17, fontWeight: "800" }}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={{ backgroundColor: "#2563eb", height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 14 }}
              onPress={() => setShowOptionsModal(false)}
            >
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Update Details Modal */}
      <Modal
        visible={showUpdateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={residentialOwnerStyles.modalOverlay}>
          <View style={residentialOwnerStyles.modalContainer}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
              <Text style={residentialOwnerStyles.modalTitle}>
                Update Location & Amenities
              </Text>
              {selectedOwner && (
                <Text style={residentialOwnerStyles.modalSubtitle}>
                  {selectedOwner.ownerName} - ID: {selectedOwner.id}
                </Text>
              )}

              {/* Street Size */}
              <View style={residentialOwnerStyles.formGroup}>
                <Text style={residentialOwnerStyles.formLabel}>Street Size Width (ft)</Text>
                <TextInput
                  style={residentialOwnerStyles.formInput}
                  placeholder="Enter width in feet"
                  keyboardType="numeric"
                  value={updateFormData.streetSizeBreadth}
                  onChangeText={(value) => handleInputChange('streetSizeBreadth', value)}
                />
              </View>

              {/* Nearby Bus Stop */}
              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="Bus Stop"
                  options={optionLists.busStop.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbyBusStop}
                  onSelect={(value) => handleInputChange('nearbyBusStop', value)}
                  colors={colors}
                />
                
                {/* Distance input field - shown only when a bus stop is selected */}
                {updateFormData.nearbyBusStop !== '' && !isNotAvailable(updateFormData.nearbyBusStop) && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={residentialOwnerStyles.formLabel}>Distance (km)</Text>
                    <TextInput
                      style={residentialOwnerStyles.formInput}
                      placeholder="Enter distance in km"
                      keyboardType="numeric"
                      value={updateFormData.busStopDistance}
                      onChangeText={(value) => handleInputChange('busStopDistance', value)}
                    />
                  </View>
                )}
              </View>

              {/* Nearby School */}
              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="School"
                  options={optionLists.school.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbySchool}
                  onSelect={(value) => handleInputChange('nearbySchool', value)}
                  colors={colors}
                />
                
                
                {updateFormData.nearbySchool !== '' && !isNotAvailable(updateFormData.nearbySchool) && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={residentialOwnerStyles.formLabel}>Distance (km)</Text>
                    <TextInput
                      style={residentialOwnerStyles.formInput}
                      placeholder="Enter distance in km"
                      keyboardType="numeric"
                      value={updateFormData.schoolDistance}
                      onChangeText={(value) => handleInputChange('schoolDistance', value)}
                    />
                  </View>
                )}
              </View>

              {/* Nearby Shopping Mall */}
              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="Shopping Mall"
                  options={optionLists.shoppingMall.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbyShoppingMall}
                  onSelect={(value) => handleInputChange('nearbyShoppingMall', value)}
                  colors={colors}
                />
                
                {/* Distance input field - shown only when a shopping mall is selected */}
                {updateFormData.nearbyShoppingMall !== '' && !isNotAvailable(updateFormData.nearbyShoppingMall) && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={residentialOwnerStyles.formLabel}>Distance (km)</Text>
                    <TextInput
                      style={residentialOwnerStyles.formInput}
                      placeholder="Enter distance in km"
                      keyboardType="numeric"
                      value={updateFormData.shoppingMallDistance}
                      onChangeText={(value) => handleInputChange('shoppingMallDistance', value)}
                    />
                  </View>
                )}
              </View>

              {/* Nearby Bank */}
              <View style={residentialOwnerStyles.formGroup}>
                <OptionSelectField
                  label="Bank"
                  options={optionLists.bank.map((item) => ({ label: item.name, value: item.name }))}
                  selectedValue={updateFormData.nearbyBank}
                  onSelect={(value) => handleInputChange('nearbyBank', value)}
                  colors={colors}
                />
                
                {/* Distance input field - shown only when a bank is selected */}
                {updateFormData.nearbyBank !== '' && !isNotAvailable(updateFormData.nearbyBank) && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={residentialOwnerStyles.formLabel}>Distance (km)</Text>
                    <TextInput
                      style={residentialOwnerStyles.formInput}
                      placeholder="Enter distance in km"
                      keyboardType="numeric"
                      value={updateFormData.bankDistance}
                      onChangeText={(value) => handleInputChange('bankDistance', value)}
                    />
                  </View>
                )}
              </View>

              {/* Buttons */}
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
                  <Text style={residentialOwnerStyles.modalSubmitButtonText}>Next</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}