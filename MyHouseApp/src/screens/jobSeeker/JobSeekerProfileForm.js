import React, { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, TouchableOpacity, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StatusBar, ActivityIndicator } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormHeader from "../../shared/components/OwnerFormHeader";
import { useTheme } from "../../context/ThemeContext";
import OwnerFormField from "../../shared/components/OwnerFormField";
import OwnerFormCard from "../../shared/components/OwnerFormCard";
import OptionSelectField from "../../shared/components/OptionSelectField";
import { SingleImagePickerSlot } from "../../shared/components/MultiImagePickerSection";
import { sanitizePhoneInput } from "../../shared/utils/phoneInput";
import { saveJobSeekerProfile, getJobSeekerProfile } from "./logic/api";
import PaymentOptionsModal from "../../shared/components/PaymentOptionsModal";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

const MAX_STEPS = 2;
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

const genderOptions = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Other", value: "other" },
];

const ageOptions = [
  { label: "Any", value: "Any" },
  { label: "18-30", value: "18-30" },
  { label: "30-50", value: "30-50" },
  { label: "50-60", value: "50-60" },
];

const educationOptions = [
  { label: "10th/12th", value: "10th/12th" },
  { label: "UG", value: "ug" },
  { label: "PG", value: "pg" },
  { label: "Diploma", value: "diploma" },
];

const experienceStatusOptions = [
  { label: "Fresher", value: "fresher" },
  { label: "Experienced", value: "experienced" },
];

const experienceYearOptions = [
  { label: "Fresher", value: "fresher" },
  { label: "1-2 Years", value: "1-2" },
  { label: "2-4 Years", value: "2-4" },
  { label: "4+ Years", value: "4+" },
];

const DEFAULT_EXPERIENCE_FIELD_OPTIONS = [
  { label: "Manager", value: "Manager" },
  { label: "Cashier", value: "Cashier" },
  { label: "Salesperson", value: "Salesperson" },
  { label: "Accountant", value: "Accountant" },
  { label: "Supervisor", value: "Supervisor" },
  { label: "Helper", value: "Helper" },
  { label: "Others", value: "Others" },
];


const canJoinImmediatelyOptions = [
  { label: "Yes", value: "yes" },
  { label: "No", value: "no" },
];

const initialProfileData = {
  signupId: null,
  name: "",
  age: "",
  gender: "",
  street: "",
  area: "",
  city: "",
  aadhar: "",
  phoneNumber: "",
  education: "",
  experienceStatus: "",
  experienceYears: "",
  experienceField: "",
  canJoinImmediately: "",
  profilePicture: "",
};

const validateStep1 = (data, errors, setErrors) => {
  const newErrors = { ...(errors || {}) };
  let ok = true;

  if (!String(data.name || "").trim()) {
    newErrors.name = "Full name is required";
    ok = false;
  } else {
    delete newErrors.name;
  }

  if (!String(data.age || "").trim()) {
    newErrors.age = "Please select an age range";
    ok = false;
  } else {
    delete newErrors.age;
  }

  if (!String(data.gender || "").trim()) {
    newErrors.gender = "Please select gender";
    ok = false;
  } else {
    delete newErrors.gender;
  }

  if (!String(data.area || "").trim()) {
    newErrors.area = "Area/Village is required";
    ok = false;
  } else {
    delete newErrors.area;
  }

  if (!String(data.city || "").trim()) {
    newErrors.city = "City/Town is required";
    ok = false;
  } else {
    delete newErrors.city;
  }

  if (data.phoneNumber && !/^\d{10}$/.test(String(data.phoneNumber))) {
    newErrors.phoneNumber = "Phone number must be exactly 10 digits";
    ok = false;
  } else if (!data.phoneNumber) {
    newErrors.phoneNumber = "Phone number is required";
    ok = false;
  } else {
    delete newErrors.phoneNumber;
  }

  if (setErrors) setErrors(newErrors);
  if (!ok) {
    Alert.alert("Validation Error", "Please correct the highlighted fields to proceed.");
  }
  return ok;
};

const validateStep2 = (data, errors, setErrors) => {
  const newErrors = { ...(errors || {}) };
  let ok = true;

  if (!String(data.education || "").trim()) {
    newErrors.education = "Education qualification is required";
    ok = false;
  } else {
    delete newErrors.education;
  }

  if (!String(data.experienceStatus || "").trim()) {
    newErrors.experienceStatus = "Please select experience status";
    ok = false;
  } else {
    delete newErrors.experienceStatus;
  }

  if (data.experienceStatus === "experienced") {
    if (!String(data.experienceYears || "").trim()) {
      newErrors.experienceYears = "Please select experience years";
      ok = false;
    } else {
      delete newErrors.experienceYears;
    }
    if (!String(data.experienceField || "").trim()) {
      newErrors.experienceField = "Please enter your experience field";
      ok = false;
    } else {
      delete newErrors.experienceField;
    }
  }

  if (!String(data.canJoinImmediately || "").trim()) {
    newErrors.canJoinImmediately = "Please select an option";
    ok = false;
  } else {
    delete newErrors.canJoinImmediately;
  }

  if (setErrors) setErrors(newErrors);
  if (!ok) {
    Alert.alert("Validation Error", "Please correct the highlighted fields to submit.");
  }
  return ok;
};

export default function JobSeekerProfileForm() {
  const navigation = useNavigation();
  const { dark, colors } = useTheme();
  const ofs = getOwnerFormStyles(colors, dark);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(initialProfileData);
  const [isSaving, setIsSaving] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [experienceFieldOptions, setExperienceFieldOptions] = useState(DEFAULT_EXPERIENCE_FIELD_OPTIONS);
  const [areaOptions, setAreaOptions] = useState([]);

  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/job-options/areas`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setAreaOptions(data.map((item) => ({
              label: item.name || item.label || item.value,
              value: item.name || item.label || item.value,
            })).filter((item) => item.value));
          }
        }
      } catch (error) {
        console.warn("[JobSeekerProfileForm] Could not load area options:", error);
      }
    };
    fetchAreas();
  }, []);

  useEffect(() => {
    const fetchTitles = async () => {
      try {
        const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';
        const res = await fetch(`${API_BASE_URL}/job-options/titles`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const formatted = data.map(item => ({
              label: item.title,
              value: item.title
            }));
            if (!formatted.some(item => item.value.toLowerCase() === 'others' || item.value.toLowerCase() === 'other')) {
              formatted.push({ label: "Others", value: "Others" });
            }
            setExperienceFieldOptions(formatted);
          }
        }
      } catch (err) {
        console.warn("[JobSeekerProfileForm] Using default experience field options:", err);
      }
    };
    fetchTitles();
  }, []);

  useFocusEffect(
    React.useCallback(() => {

      const loadProfile = async () => {
        try {
          const userDetailsRaw = await AsyncStorage.getItem("userDetails");
          const userDetails = userDetailsRaw ? JSON.parse(userDetailsRaw) : null;
          const signupId = userDetails?.id || userDetails?.signupId;

          let prefilledName = "";

          // Prefer the name the user registered/logged in with.
          if (userDetails?.name && String(userDetails.name).trim()) {
            prefilledName = String(userDetails.name).trim();
          }

          // Fall back to an existing saved profile for this account.
          if (!prefilledName) {
            const query = {};
            if (signupId) query.signupId = signupId;
            try {
              const loaded = await getJobSeekerProfile(query);
              if (loaded && typeof loaded === "object" && String(loaded.name || "").trim()) {
                prefilledName = loaded.name;
              }
            } catch (_err) {
              // ignore
            }
          }

          // Last resort: locally cached profile.
          if (!prefilledName) {
            const stored = await AsyncStorage.getItem("jobSeekerProfile");
            if (stored) {
              const parsed = JSON.parse(stored);
              if (parsed.name) {
                prefilledName = parsed.name;
              }
            }
          }

          let prefilledPhone = "";
          if (userDetails?.contact || userDetails?.contact_number) {
            prefilledPhone = sanitizePhoneInput(String(userDetails.contact || userDetails.contact_number));
          }

          setCurrentStep(1);
          setFormData({
            ...initialProfileData,
            name: prefilledName,
            phoneNumber: prefilledPhone,
            signupId: signupId || null,
          });
        } catch (err) {
          console.error("[JobSeekerProfileForm] Failed to load profile:", err);
        }
      };
      loadProfile();
    }, [])
  );

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors && errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleNext = () => {
    if (!validateStep1(formData, errors, setErrors)) return;
    setCurrentStep(2);
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSubmit = async (paymentMethod) => {
    if (!validateStep2(formData, errors, setErrors)) return;
    if (!paymentMethod) {
      Keyboard.dismiss();
      setPaymentModalVisible(true);
      return;
    }
    if (!["cash", "upi"].includes(paymentMethod)) {
      Alert.alert("Payment Required", "Please select cash or UPI to continue.");
      return;
    }

    try {
      setIsSaving(true);

      const submitData = {
        ...formData,
        paymentMethod,
        paymentStatus: paymentMethod === "upi" ? "paid" : "pending",
      };
      if (formData.experienceStatus === "fresher") {
        submitData.experienceYears = "";
        submitData.experienceField = "";
      }

      let saved = false;
      try {
        const response = await saveJobSeekerProfile(submitData);
        if (response?.profilePicture) {
          submitData.profilePicture = response.profilePicture;
        }
        if (response?.profileId) {
          await AsyncStorage.setItem("jobSeekerProfileId", String(response.profileId));
          saved = true;
        }
      } catch (saveErr) {
        console.warn("[JobSeekerProfileForm] Backend save failed, using fallback AsyncStorage:", saveErr);
      }

      await AsyncStorage.setItem("jobSeekerProfile", JSON.stringify(submitData));
      setPaymentModalVisible(false);

      if (saved) {
        Alert.alert(
          "Success",
          "Your details have been updated successfully",
          [
            {
              text: "OK",
              onPress: () => navigation.navigate("JobSeeker"),
            },
          ],
          { cancelable: false }
        );
      } else {
        Alert.alert(
          "Saved Locally",
          "Profile was saved on your device. Backend save failed — please check your server connection.",
          [
            {
              text: "OK",
              onPress: () => navigation.goBack(),
            },
          ],
          { cancelable: false }
        );
      }
    } catch (error) {
      console.error("[JobSeekerProfileForm] Save error:", error);
      Alert.alert("Error", "Failed to save your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderStep1Personal = () => (
    <OwnerFormCard
      title="Personal Details"
      subtitle="Page 1 of 2 — Name, contact and location"
      colors={ofs.themeColors}
      dark={dark}
    >
      <OwnerFormField
        label="Full Name *"
        value={formData.name}
        onChangeText={(value) => handleInputChange("name", value)}
        colors={ofs.themeColors}
        dark={dark}
        error={errors.name}
      />
      <OptionSelectField
        label="Age *"
        options={ageOptions}
        selectedValue={formData.age || ""}
        onSelect={(value) => handleInputChange("age", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      <OptionSelectField
        label="Gender *"
        options={genderOptions}
        selectedValue={formData.gender || ""}
        onSelect={(value) => handleInputChange("gender", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      <OwnerFormField
        label="Street *"
        value={formData.street}
        onChangeText={(value) => handleInputChange("street", value)}
        colors={ofs.themeColors}
        dark={dark}
      />
      <OptionSelectField
        label="Area/Village *"
        options={areaOptions}
        selectedValue={formData.area || ""}
        onSelect={(value) => handleInputChange("area", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      <OwnerFormField
        label="Town/City *"
        value={formData.city}
        onChangeText={(value) => handleInputChange("city", value)}
        colors={ofs.themeColors}
        dark={dark}
        error={errors.city}
      />
      <OwnerFormField
        label="Phone Number *"
        value={formData.phoneNumber}
        onChangeText={(value) => {
          const digits = sanitizePhoneInput(value).slice(0, 10);
          handleInputChange("phoneNumber", digits);
        }}
        keyboardType="numeric"
        placeholder="10-digit mobile number"
        colors={ofs.themeColors}
        dark={dark}
        error={errors.phoneNumber}
      />
    </OwnerFormCard>
  );

  const renderStep2Education = () => (
    <OwnerFormCard
      title="Educational Qualification & Experience"
      subtitle="Page 2 of 2 — Education and work background"
      colors={ofs.themeColors}
      dark={dark}
    >
      <OptionSelectField
        label="Education Qualification *"
        options={educationOptions}
        selectedValue={formData.education || ""}
        onSelect={(value) => handleInputChange("education", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      <OptionSelectField
        label="Experience Status *"
        options={experienceStatusOptions}
        selectedValue={formData.experienceStatus || ""}
        onSelect={(value) => handleInputChange("experienceStatus", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      {formData.experienceStatus === "experienced" && (
        <>
          <OptionSelectField
            label="Experience Years *"
            options={experienceYearOptions}
            selectedValue={formData.experienceYears || ""}
            onSelect={(value) => handleInputChange("experienceYears", value)}
            colors={ofs.themeColors}
            dark={dark}
            collapsible
          />
          <OptionSelectField
            label="Experience Field *"
            options={experienceFieldOptions}
            selectedValue={formData.experienceField || ""}
            onSelect={(value) => handleInputChange("experienceField", value)}
            colors={ofs.themeColors}
            dark={dark}
            collapsible
          />
        </>
      )}
      <OptionSelectField
        label="Can Join Immediately *"
        options={canJoinImmediatelyOptions}
        selectedValue={formData.canJoinImmediately || ""}
        onSelect={(value) => handleInputChange("canJoinImmediately", value)}
        colors={ofs.themeColors}
        dark={dark}
        collapsible
      />
      <SingleImagePickerSlot
        label="Profile Picture"
        helperText="Optional: upload a clear photo for your profile."
        uri={formData.profilePicture}
        onChangeUri={(uri) => handleInputChange("profilePicture", uri)}
        colors={ofs.themeColors}
        dark={dark}
      />
    </OwnerFormCard>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={ofs.screen}
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0f213d" />

      <OwnerFormHeader
        title="Add My Profile"
        step={currentStep}
        maxSteps={MAX_STEPS}
        dark={dark}
      />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ofs.scrollContent}
      >
        <View style={ofs.formCenterWrap}>
          {currentStep === 1 && renderStep1Personal()}
          {currentStep === 2 && renderStep2Education()}

          <View style={ofs.formActionsRow}>
            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnOutline]}
              onPress={handleBack}
              disabled={isSaving}
            >
              <Text style={ofs.formActionBtnOutlineText}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnPrimary]}
              onPress={currentStep === 1 ? handleNext : () => handleSubmit()}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={ofs.formActionBtnText}>
                  {currentStep === 1 ? "Next" : "Save Profile"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <PaymentOptionsModal
        visible={paymentModalVisible}
        onCancel={() => setPaymentModalVisible(false)}
        onSubmit={handleSubmit}
        isSubmitting={isSaving}
        colors={ofs.themeColors}
      />


    </KeyboardAvoidingView>
  );
}
