import React, { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, StatusBar, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormHeader from "../../shared/components/OwnerFormHeader";
import { useTheme } from "../../context/ThemeContext";
import { sanitizePhoneInput } from "../../shared/utils/phoneInput";
import { initialFormData } from "./logic/mainLogic";
import { saveJobSeeker } from "./logic/api";
import Step1PersonalDetails from "./Step1PersonalDetails";
import Step2JobRelatedDetails from "./Step2JobRelatedDetails";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

const MAX_STEPS = 2;

const validateStep1 = (formData) => {
  const required = ["fullName", "mobileNumber", "age", "gender", "street", "area", "city"];
  for (const field of required) {
    if (!String(formData[field] || "").trim()) {
      const labels = { fullName: "Full Name", mobileNumber: "Mobile Number", age: "Age", gender: "Gender", street: "Street", area: "Area", city: "City" };
      Alert.alert("Validation Error", `Please fill: ${labels[field]}`);
      return false;
    }
  }
  if (!/^\d{10}$/.test(formData.mobileNumber)) {
    Alert.alert("Validation Error", "Please enter a valid 10-digit mobile number.");
    return false;
  }
  const age = parseInt(formData.age, 10);
  if (age < 14 || age > 100) {
    Alert.alert("Validation Error", "Please enter a valid age between 14 and 100.");
    return false;
  }
  return true;
};

const validateStep2 = (formData) => {
  const required = ["experience", "education", "canJoinImmediately"];
  for (const field of required) {
    if (!String(formData[field] || "").trim()) {
      const labels = { experience: "Experience", education: "Education", canJoinImmediately: "Availability" };
      Alert.alert("Validation Error", `Please fill: ${labels[field]}`);
      return false;
    }
  }
  if (formData.experience === "experienced") {
    const experienceRequired = ["experienceYears", "lastWorkingShop", "addExperience"];
    for (const field of experienceRequired) {
      if (!String(formData[field] || "").trim()) {
        const labels = { experienceYears: "Experience Years", lastWorkingShop: "Last Working Place", addExperience: "Experience Field" };
        Alert.alert("Validation Error", `Please fill: ${labels[field]}`);
        return false;
      }
    }
    const isOther = formData.addExperience === "Others" || formData.addExperience === "Other";
    if (isOther && !String(formData.otherExperience || "").trim()) {
      Alert.alert("Validation Error", "Please specify your other experience in Step 2.");
      return false;
    }
  }
  return true;
};

export default function JobSeekerForm({ route }) {
  const navigation = useNavigation();
  const { dark, colors } = useTheme();
  const ofs = getOwnerFormStyles(colors, dark);
  const { job } = route.params || {};

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validateField = (field, value) => {
    let error = null;
    if (field === "mobileNumber") {
      if (value && value.length !== 10) {
        error = "Please enter a valid 10-digit mobile number";
      }
    } else if (field === "aadharNumber") {
      if (value && value.length > 0 && value.length !== 12) {
        error = "Aadhar number must be exactly 12 digits";
      }
    }
    return error;
  };

  useEffect(() => {
    const prefillFromAccount = async () => {
      try {
        const stored = await AsyncStorage.getItem("userDetails");
        if (!stored) return;
        const user = JSON.parse(stored);
        const accountContact = user?.contact || user?.contact_number;
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || user?.name || "",
          mobileNumber:
            prev.mobileNumber ||
            (accountContact ? sanitizePhoneInput(String(accountContact)) : ""),
        }));
      } catch (error) {
        console.error("[JobSeekerForm] Could not prefill from account:", error);
      }
    };
    prefillFromAccount();
  }, []);

  const handleFieldBlur = (field, value) => {
    const error = validateField(field, value);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1(formData)) return;
    setStep((prev) => Math.min(prev + 1, MAX_STEPS));
  };

  const handleBack = () => navigation.goBack();

  const handleSubmit = async () => {
    if (!validateStep2(formData)) return;

    try {
      setIsSubmitting(true);

      const effectiveExperience = (formData.addExperience === "Others" || formData.addExperience === "Other") && formData.otherExperience
        ? formData.otherExperience
        : formData.addExperience;

      // Save job seeker data to API
      const submitData = {
        fullName: formData.fullName,
        mobileNumber: formData.mobileNumber,
        age: formData.age,
        gender: formData.gender,
        street: formData.street,
        area: formData.area,
        city: formData.city,
        contactNo: formData.contactNo,
        aadharNumber: formData.aadharNumber,
        profilePicture: formData.profilePicture,
        experience: formData.experience,
        education: formData.education,
        experienceYears: formData.experienceYears,
        lastWorkingShop: formData.lastWorkingShop,
        addExperience: effectiveExperience,
        canJoinImmediately: formData.canJoinImmediately,
        jobGiverJobId: job?.id
      };

      const response = await saveJobSeeker(submitData);
      
      // Save the job seeker ID to AsyncStorage
      if (response?.jobSeekerId || response?.id) {
        await AsyncStorage.setItem('jobSeekerId', String(response.jobSeekerId || response.id));
        // Also save the mobile number for future lookups
        await AsyncStorage.setItem('jobSeekerMobile', formData.mobileNumber);
      }

      Alert.alert(
        "Success",
        "Your job application has been submitted successfully!",
        [
          {
            text: "OK",
            onPress: () => {
              setFormData(initialFormData);
              setStep(1);
              navigation.goBack();
            },
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      console.error("Error submitting job seeker form:", error);
      Alert.alert("Error", error.message || "Failed to save your details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    const stepProps = {
      formData,
      handleInputChange,
      errors,
      onBlur: handleFieldBlur,
      colors: ofs.themeColors,
      dark,
    };

    if (step === 1) return <Step1PersonalDetails {...stepProps} />;
    return <Step2JobRelatedDetails {...stepProps} />;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={ofs.screen}
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0f213d" />

      <OwnerFormHeader
        title="Job Seeker Profile"
        step={step}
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
          {renderStep()}

          <View style={ofs.formActionsRow}>
            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnOutline]}
              onPress={handleBack}
              disabled={isSubmitting}
            >
              <Text style={ofs.formActionBtnOutlineText}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnPrimary]}
              onPress={step < MAX_STEPS ? handleNext : handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={ofs.formActionBtnText}>
                  {step < MAX_STEPS ? "Next" : "Submit"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>


    </KeyboardAvoidingView>
  );
}
