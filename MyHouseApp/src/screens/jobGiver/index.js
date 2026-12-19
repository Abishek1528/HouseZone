import React, { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, StatusBar, ActivityIndicator, Keyboard } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormHeader from "../../shared/components/OwnerFormHeader";
import { useTheme } from "../../context/ThemeContext";
import { sanitizePhoneInput } from "../../shared/utils/phoneInput";
import { initialFormData } from "./logic/mainLogic";
import { saveJobGiverStep1, saveJobGiverStep2, saveJobGiverStep3 } from "./logic/api";
import Step1ShopDetails from "./Step1ShopDetails";
import Step2JobDetails from "./Step2JobDetails";
import Step3ShopPhotos from "./Step3ShopPhotos";
import PaymentOptionsModal from "../../shared/components/PaymentOptionsModal";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

const MAX_STEPS = 3;

const validateStep1 = (formData) => {
  const required = ["ownerName", "shopName", "shopType", "area", "city", "contact"];
  for (const field of required) {
    if (!String(formData[field] || "").trim()) {
      const labels = {
        ownerName: "Owner Name",
        shopName: "Company Name",
        shopType: "Company Type",
        area: "Area/Village",
        city: "Town/City",
        contact: "Contact",
      };
      Alert.alert("Validation Error", `Please fill: ${labels[field]}`);
      return false;
    }
  }
  if (!/^\d{10}$/.test(formData.contact)) {
    Alert.alert("Validation Error", "Please enter a valid 10-digit contact number.");
    return false;
  }
  if (formData.alternateNumber && !/^\d{10}$/.test(formData.alternateNumber)) {
    Alert.alert("Validation Error", "Please enter a valid 10-digit alternate number.");
    return false;
  }
  return true;
};

const validateStep2 = (formData) => {
  const required = ["jobTitle", "employmentType", "age", "gender", "education", "experienceYear", "workStartTime", "workEndTime"];
  for (const field of required) {
    if (!String(formData[field] || "").trim()) {
      const labels = {
        jobTitle: "Job Title",
        employmentType: "Employment Type",
        age: "Age Group",
        gender: "Gender Requirement",
        education: "Education Requirement",
        experienceYear: "Experience",
        workStartTime: "Work Start Time",
        workEndTime: "Work End Time",
      };
      Alert.alert("Validation Error", `Please fill: ${labels[field]}`);
      return false;
    }
  }
  const isOtherTitle = formData.jobTitle === "Others" || formData.jobTitle === "Other";
  if (isOtherTitle && !String(formData.otherJobTitle || "").trim()) {
    Alert.alert("Validation Error", "Please specify your job title in Page 2.");
    return false;
  }
  // Only require experienceField if experienceYear requires specific field details (not "fresh", "fresher", or "any")
  const isExperienced =
    formData.experienceYear &&
    formData.experienceYear !== "fresh" &&
    formData.experienceYear !== "fresher" &&
    formData.experienceYear !== "any";

  if (isExperienced && !String(formData.experienceField || "").trim()) {
    Alert.alert("Validation Error", "Please enter your Experience Field in Page 2.");
    return false;
  }
  return true;
};

const validateStep3 = (formData) => {
  if (!String(formData.salaryOffering || "").trim()) {
    Alert.alert("Validation Error", "Please enter salary offering per month.");
    return false;
  }
  if (!formData.shopPhoto1) {
    Alert.alert("Validation Error", "Please upload a shop photo.");
    return false;
  }
  return true;
};

export default function AddJobGiver() {
  const navigation = useNavigation();
  const { dark, colors } = useTheme();
  const ofs = getOwnerFormStyles(colors, dark);

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  useEffect(() => {
    const prefillFromAccount = async () => {
      try {
        const stored = await AsyncStorage.getItem("userDetails");
        if (!stored) return;
        const user = JSON.parse(stored);
        const accountContact = user?.contact || user?.contact_number;
        setFormData((prev) => ({
          ...prev,
          ownerName: prev.ownerName || user?.name || "",
          contact:
            prev.contact ||
            (accountContact ? sanitizePhoneInput(String(accountContact)) : ""),
        }));
      } catch (error) {
        console.error("[AddJobGiver] Could not prefill from account:", error);
      }
    };
    prefillFromAccount();
  }, []);

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const needsExperienceField =
        next.experienceYear === "1year" || next.experienceYear === "2plus";
      const effectiveTitle = (next.jobTitle === "Others" || next.jobTitle === "Other") && next.otherJobTitle
        ? next.otherJobTitle
        : next.jobTitle;
      if (field === "experienceYear" && needsExperienceField && effectiveTitle) {
        next.experienceField = effectiveTitle;
      } else if ((field === "jobTitle" || field === "otherJobTitle") && needsExperienceField) {
        next.experienceField = effectiveTitle;
      }
      return next;
    });
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1(formData)) return;
    if (step === 2 && !validateStep2(formData)) return;
    setStep((prev) => Math.min(prev + 1, MAX_STEPS));
  };

  const handleBack = () => navigation.goBack();

  const handleSubmit = async (paymentMethod) => {
    if (!validateStep3(formData)) return;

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
      setIsSubmitting(true);

      // Step 1: Save personal info
      const step1Data = {
        ownerName: formData.ownerName,
        shopName: formData.shopName,
        shopType: formData.shopType,
        area: formData.area,
        city: formData.city,
        landmark: formData.landmark,
        contact: formData.contact,
        alternateNumber: formData.alternateNumber,
      };
      const step1Response = await saveJobGiverStep1(step1Data);
      const jobGiverId = step1Response.jobGiverId;

      const effectiveJobTitle = (formData.jobTitle === "Others" || formData.jobTitle === "Other") && formData.otherJobTitle
        ? formData.otherJobTitle
        : formData.jobTitle;

      // Step 2: Save job details
      const step2Data = {
        jobGiverId: jobGiverId,
        jobTitle: effectiveJobTitle,
        employmentType: formData.employmentType,
        age: formData.age,
        gender: formData.gender,
        education: formData.education,
        experienceYear: formData.experienceYear,
        experienceField: formData.experienceField || effectiveJobTitle || 'N/A',
        workingTimeStart: formData.workStartTime,
        workingTimeEnd: formData.workEndTime,
        workingTimings: formData.workTimings,
      };
      await saveJobGiverStep2(step2Data);

      // Step 3: Save salary, skills, and photos (uploads to Cloudinary & saves URLs in Aiven)
      const step3Data = {
        jobGiverId: jobGiverId,
        salaryOffering: formData.salaryOffering,
        otherSkills: formData.otherSkills,
        shopPhoto1: formData.shopPhoto1,
        shopPhoto2: formData.shopPhoto2,
        shopPhoto3: formData.shopPhoto3,
        paymentMethod,
      };
      await saveJobGiverStep3(step3Data);

      try {
        await AsyncStorage.setItem('jobGiverId', String(jobGiverId));
      } catch (storeErr) {
        console.warn('[AddJobGiver] Could not save jobGiverId to AsyncStorage:', storeErr);
      }

      Alert.alert(
        "Success",
        "Job posting submitted. It will appear to job seekers after admin approval.",
        [
          {
            text: "OK",
            onPress: () => {
              setPaymentModalVisible(false);
              setFormData(initialFormData);
              setStep(1);
              navigation.goBack();
            },
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      console.error("Error submitting job giver form:", error);
      Alert.alert("Error", error.message || "Failed to save job details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    const stepProps = {
      formData,
      handleInputChange,
      colors: ofs.themeColors,
      dark,
    };

    if (step === 1) return <Step1ShopDetails {...stepProps} />;
    if (step === 2) return <Step2JobDetails {...stepProps} />;
    return <Step3ShopPhotos {...stepProps} />;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={ofs.screen}
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0f213d" />

      <OwnerFormHeader
        title="Job Giver"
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
              onPress={step < MAX_STEPS ? handleNext : () => handleSubmit()}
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

      <PaymentOptionsModal
        visible={paymentModalVisible}
        onCancel={() => setPaymentModalVisible(false)}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        colors={ofs.themeColors}
      />


    </KeyboardAvoidingView>
  );
}
