import React, { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, TouchableOpacity, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StatusBar, ActivityIndicator } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import categoryContentStyles from "../../styles/categoryContentStyles";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormHeader from "./OwnerFormHeader";
import Step1Address from "./Step1Address";
import Step3PaymentImages from "./Step3PaymentImages";
import PaymentOptionsModal from "./PaymentOptionsModal";
import { handleStep1InputChange } from "./logic/step1Logic";
import { handleImageSelect, handleRemoveImage } from "./logic/step3Logic";
import { handleNext } from "./logic/navigationLogic";
import { useTheme } from "../../context/ThemeContext";
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

const BaseForm = ({
  title,
  step2Component: Step2Component,
  initialFormData,
  validationFunction,
  successMessage,
  navigationTarget,
  category
}) => {
  const navigation = useNavigation();
  const route = useRoute();
  const { dark, colors } = useTheme();
  const { role } = route.params || { role: "Owner" };

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const usesListingPayment = ["residential", "business", "vehicles", "machinery"].includes(category);
  const paymentUsesTwoStepForm = category === "vehicles" || category === "machinery";

  const validateField = (field, value) => {
    let error = null;
    if (field === "pincode") {
      if (value && value.length !== 6) {
        error = "Please enter a valid 6-digit pincode";
      }
    } else if (field === "contactNo") {
      if (value && value.length !== 10) {
        error = "Please enter a valid 10-digit contact number";
      }
    }
    return error;
  };

  useEffect(() => {
    const prefillOwnerContactFromAccount = async () => {
      try {
        const stored = await AsyncStorage.getItem('userDetails');
        if (!stored) return;
        const user = JSON.parse(stored);
        const accountContact = user?.contact || user?.contact_number;
        if (!accountContact) return;

        setFormData((prev) => ({
          ...prev,
          name: prev.name || user?.name || '',
          contactNo: prev.contactNo || String(accountContact).replace(/\D/g, '').slice(-10),
        }));
      } catch (error) {
        console.error(`[${title}] Could not prefill owner form from account:`, error);
      }
    };
    prefillOwnerContactFromAccount();
  }, []);

  const getSafeImagesArray = (value) => {
    if (Array.isArray(value)) return value;
    if (value == null) return [];
    return [];
  };

  const handleImageSelection = handleImageSelect(formData, setFormData);
  const handleImageRemoval = handleRemoveImage(formData, setFormData);

  const handleStep1Change = handleStep1InputChange(formData, setFormData, setErrors);

  const handleFieldBlur = (field, value) => {
    const error = validateField(field, value);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  };

  const handleInputChange = (field, value) => {
    try {
      setFormData((prev) => usesListingPayment && field === "rentalType"
        ? {
            ...prev,
            rentalType: value,
            advanceAmount: "",
            rentAmount: "",
            leaseAmount: "",
          }
        : {
            ...prev,
            [field]: value,
          });
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors(prev => ({
          ...prev,
          [field]: null
        }));
      }
    } catch (error) {
      console.error(`[${title}] Failed to update field`, {
        category,
        step,
        field,
        value,
        error: error?.message || error,
      });
      Alert.alert("Error", `Unable to update field "${field}". Please try again.`);
    }
  };

  // VALIDATIONS
  const validateStep1 = () => {
    const requiredFields = ["name", "doorNo", "street", "pincode", "area", "city", "contactNo"];
    const fieldLabels = {
      name: "Name of the owner/person",
      doorNo: "Door Number",
      street: "Street",
      pincode: "Pincode",
      area: "Area",
      city: "City",
      contactNo: "Contact Number",
    };
    for (const field of requiredFields) {
      if (!formData[field]) {
        Alert.alert("Validation Error", `Please fill: ${fieldLabels[field]}`);
        return false;
      }
    }

    // Numeric validation for Step 1
    const pincodeRegex = /^\d{6}$/;
    if (!pincodeRegex.test(formData.pincode)) {
      Alert.alert("Validation Error", "Please enter a valid 6-digit pincode.");
      return false;
    }

    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(formData.contactNo)) {
      Alert.alert("Validation Error", "Please enter a valid 10-digit contact number.");
      return false;
    }

    return true;
  };

  const validateStep2 = () => {
    // If it's residential, validate the dimensions
    if (category === "residential") {
      const numericFields = [
        "hallLength", "hallBreadth", 
        "kitchenLength", "kitchenBreadth"
      ];

      for (const field of numericFields) {
        if (formData[field]) {
          const val = parseFloat(formData[field]);
          if (isNaN(val) || val <= 0) {
            Alert.alert("Validation Error", `Please enter a valid positive number for ${field}`);
            return false;
          }
        }
      }

      // Validate bedrooms if any
      const numBedrooms = parseInt(formData.noOfBedrooms);
      if (!isNaN(numBedrooms) && numBedrooms > 0) {
        for (let i = 1; i <= numBedrooms; i++) {
          const lenField = `bedroom${i}Length`;
          const breadField = `bedroom${i}Breadth`;
          
          if (formData[lenField]) {
            const val = parseFloat(formData[lenField]);
            if (isNaN(val) || val <= 0) {
              Alert.alert("Validation Error", `Please enter a valid positive number for Bedroom ${i} Length`);
              return false;
            }
          }
          if (formData[breadField]) {
            const val = parseFloat(formData[breadField]);
            if (isNaN(val) || val <= 0) {
              Alert.alert("Validation Error", `Please enter a valid positive number for Bedroom ${i} Breadth`);
              return false;
            }
          }
        }
      }
    }
    return true;
  };

  const validateStep3 = () => {
    // Shared validation for Step 3 (Payment and Images)
    const leaseVal = formData.leaseAmount;
    const advanceVal = formData.advanceAmount;
    const rentVal = formData.rentAmount || formData.monthlyRent;

    // Helper to check if a value is a valid positive number
    const isValidAmount = (val) => {
      if (val === undefined || val === null || val === '') return false;
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    };

    const hasLease = isValidAmount(leaseVal);
    const hasAdvance = isValidAmount(advanceVal);
    const hasRent = isValidAmount(rentVal);

    const MAX_AMOUNT = 999999999;
    if (usesListingPayment) {
      if (!formData.rentalType) {
        Alert.alert("Validation Error", "Please choose Rental or Lease.");
        return false;
      }

      const isRental = formData.rentalType === "rental";
      const hasValidPayment = isRental
        ? hasAdvance && hasRent
        : formData.rentalType === "lease" && hasLease;
      if (!hasValidPayment) {
        Alert.alert(
          "Validation Error",
          isRental
            ? "Please enter a valid Advance Amount and Monthly Rent."
            : "Please enter a valid Lease Amount."
        );
        return false;
      }

      const selectedAmounts = isRental
        ? [advanceVal, rentVal]
        : [leaseVal];
      if (selectedAmounts.some((amount) => parseFloat(amount) > MAX_AMOUNT)) {
        Alert.alert("Validation Error", "Payment amount exceeds the maximum allowed limit.");
        return false;
      }
    } else {
      // Other categories support either lease pricing or rental pricing.
      if (!hasLease && !(hasAdvance && hasRent)) {
        Alert.alert(
          "Validation Error",
          "Please provide either a valid Lease Amount OR both Advance Amount and Monthly Rent in Step 3."
        );
        return false;
      }
      if (hasLease && parseFloat(leaseVal) > MAX_AMOUNT) {
        Alert.alert("Validation Error", "Lease Amount exceeds the maximum allowed limit.");
        return false;
      }
      if (hasAdvance && parseFloat(advanceVal) > MAX_AMOUNT) {
        Alert.alert("Validation Error", "Advance Amount exceeds the maximum allowed limit.");
        return false;
      }
      if (hasRent && parseFloat(rentVal) > MAX_AMOUNT) {
        Alert.alert("Validation Error", "Monthly Rent exceeds the maximum allowed limit.");
        return false;
      }
    }

    const images = getSafeImagesArray(formData.images);
    if (images.length < 4) {
      Alert.alert("Validation Error", "Please add at least 4 images of your property");
      return false;
    }

    return true;
  };

  // Handle next step WITHOUT saving data
  const handleNextStep = () => {
    // Validate current step before proceeding
    if (step === 1) {
      if (!validateStep1()) return;
    } else if (step === 2) {
      // For Step 2, we use the custom validation function if provided, plus internal validation
      if (validationFunction) {
        let isValid = false;
        try {
          isValid = validationFunction(formData);
        } catch (error) {
          console.error(`[${title}] Step 2 validation crashed`, {
            category,
            step,
            formData,
            error: error?.message || error,
          });
          Alert.alert("Error", "Step 2 validation failed unexpectedly. Please review the entered fields.");
          return;
        }
        if (!isValid) return;
      }
      if (!validateStep2()) return;
    }

    handleNext(step, setStep, () => { });
  };

  // Handle going back to the previous screen
  const handleGoBack = () => {
    navigation.goBack();
  };

  // Handle form submission (for final submit) - validate and save all steps
  const handleFormSubmit = async (paymentMethod) => {
    // Prevent multiple submissions
    if (isSubmitting) {
      return;
    }

    if (usesListingPayment && !paymentMethod) {
      if (!validateStep1()) {
        setStep(1);
        return;
      }

      if (validationFunction) {
        try {
          if (!validationFunction(formData)) {
            setStep(2);
            return;
          }
        } catch (error) {
          console.error(`[${title}] Step 2 validation crashed`, {
            category,
            step,
            formData,
            error: error?.message || error,
          });
          Alert.alert("Error", "Step 2 validation failed unexpectedly. Please review the entered fields.");
          return;
        }
      }

      if (!validateStep3()) {
        setStep(paymentUsesTwoStepForm ? 2 : 3);
        return;
      }

      Keyboard.dismiss();
      setPaymentModalVisible(true);
      return;
    }

    if (usesListingPayment && !["cash", "upi"].includes(paymentMethod)) {
      Alert.alert("Payment Required", "Please select cash or UPI to continue.");
      return;
    }

    setIsSubmitting(true);

    try {
      // For vehicles and machinery categories, we only have 2 steps (step3 is integrated into step2)
      const isVehiclesCategory = title === "Add Vehicle";
      const isMachineryCategory = title === "Add Machinery";
      const isTwoStepCategory = isVehiclesCategory || isMachineryCategory;

      if (isTwoStepCategory) {
        // For vehicles and machinery, validate step 1 and step 2 (which includes payment and images)
        if (!validateStep1()) {
          setStep(1);
          setIsSubmitting(false);
          return;
        }

        // Validate step 2 using the provided validation function
        if (validationFunction) {
          const isValid = validationFunction(formData);
          if (!isValid) {
            setStep(2);
            setIsSubmitting(false);
            return;
          }
        }

        if (!validateStep3()) {
          setStep(2);
          setIsSubmitting(false);
          return;
        }

        // For vehicles category, save data to database
        if (category === "vehicles") {
          try {
            // Save step 1 data to the database
            const step1Data = {
              name: formData.name,
              doorNo: formData.doorNo,
              street: formData.street,
              pincode: formData.pincode,
              area: formData.area,
              city: formData.city,
              contactNo: formData.contactNo
            };

            const { saveVehiclesStep1, saveVehiclesStep2, uploadVehiclesImages } = await import("../../screens/vehicles/logic/api");
            const step1Response = await saveVehiclesStep1(step1Data);
            
            if (!step1Response) {
              throw new Error("No response received from vehicles step 1 save");
            }
            
            const voNo = step1Response.voNo || step1Response.id || step1Response.insertId;

            if (!voNo) {
              throw new Error("Failed to obtain vehicle owner id from step1 response: " + JSON.stringify(step1Response));
            }

            // Upload images to Cloudinary first and pass returned URLs to step2
            const imagesToUpload = getSafeImagesArray(formData.images).slice(0, 12);
            let uploadedImageUrls = [];
            if (imagesToUpload.length > 0) {
              const uploadResult = await uploadVehiclesImages(voNo, imagesToUpload);
              uploadedImageUrls = uploadResult?.images || [];
            }

            const step2Data = {
              voNo: voNo,
              vehicles: formData.vehicles,
              images: uploadedImageUrls,
              rentalType: formData.rentalType,
              advanceAmount: formData.advanceAmount,
              monthlyRent: formData.rentAmount,
              leaseAmount: formData.leaseAmount,
              paymentMethod
            };

            console.log('Prepared step2 data:', step2Data);

            await saveVehiclesStep2(step2Data);

            Alert.alert(
              "Success",
              successMessage,
              [
                {
                  text: "OK",
                  onPress: () => {
                    setPaymentModalVisible(false);
                    setFormData(initialFormData);
                    setStep(1);
                    navigation.goBack();
                  }
                }
              ]
            );
          } catch (vehiclesError) {
            console.error("Error saving vehicles data:", vehiclesError);
            Alert.alert("Error", "Failed to save vehicles data: " + (vehiclesError.message || "Unknown error"));
            setIsSubmitting(false);
            return;
          }
        } else if (category === "machinery") {
          try {
            // Save step 1 similar to vehicles
            const step1Data = {
              name: formData.name,
              doorNo: formData.doorNo,
              street: formData.street,
              pincode: formData.pincode,
              area: formData.area,
              city: formData.city,
              contactNo: formData.contactNo
            };

            const { saveMachineryStep1, saveMachineryStep2, uploadMachineryImages } = await import("../../screens/machinery/logic/api");
            const step1Response = await saveMachineryStep1(step1Data);
            
            if (!step1Response) {
              throw new Error("No response received from machinery step 1 save");
            }
            
            const moNo = step1Response.moNo || step1Response.id || step1Response.insertId;

            if (!moNo) {
              throw new Error("Failed to obtain machinery owner id from step1 response: " + JSON.stringify(step1Response));
            }

            // Upload images to Cloudinary first and attach returned URLs to step2Data
            const safeMachineryImages = getSafeImagesArray(formData.images).slice(0, 7);
            let uploadedImageUrls = [];
            if (safeMachineryImages.length > 0) {
              const uploadResult = await uploadMachineryImages(moNo, safeMachineryImages);
              uploadedImageUrls = uploadResult?.images || [];
            }

            const step2Data = { 
              ...formData, 
              moNo,
              images: uploadedImageUrls,
              rentalType: formData.rentalType,
              advanceAmount: formData.advanceAmount,
              monthlyRent: formData.rentAmount,
              leaseAmount: formData.leaseAmount,
              paymentMethod
            };
            console.log('Prepared machinery step2 data:', step2Data);
            await saveMachineryStep2(step2Data);

            Alert.alert(
              "Success",
              successMessage,
              [
                {
                  text: "OK",
                  onPress: () => {
                    setPaymentModalVisible(false);
                    setFormData(initialFormData);
                    setStep(1);
                    navigation.goBack();
                  }
                }
              ]
            );
          } catch (machError) {
            console.error("Error saving machinery data:", machError);
            Alert.alert("Error", "Failed to save machinery data: " + (machError.message || "Unknown error"));
            setIsSubmitting(false);
            return;
          }
        } else {
          // For other two-step categories, show success message
          Alert.alert(
            "Success",
            successMessage,
            [
              {
                text: "OK",
                onPress: () => navigation.navigate(navigationTarget, { role: "Owner" })
              }
            ]
          );
        }
      } else {
        // Standard 3-step process for other categories
        // Validate step 1
        if (!validateStep1()) {
          setStep(1);
          setIsSubmitting(false);
          return;
        }

        // Validate step 2 using the provided validation function
        if (validationFunction) {
          const isValid = validationFunction(formData);
          if (!isValid) {
            setStep(2);
            setIsSubmitting(false);
            return;
          }
        }

        // Validate step 3
        if (!validateStep3()) {
          setStep(3);
          setIsSubmitting(false);
          return;
        }

        // For residential forms, save all data to the database
        if (category === "residential") {
          try {
            // Save step 1 data to the database
            const step1Data = {
              name: formData.name,
              doorNo: formData.doorNo,
              street: formData.street,
              pincode: formData.pincode,
              area: formData.area,
              city: formData.city,
              contactNo: formData.contactNo
            };

            let roNo;
            try {
              const { saveResidentialStep1 } = await import("../../screens/residential/logic/api");
              console.log("Saving step 1 data:", step1Data);
              const step1Response = await saveResidentialStep1(step1Data);
              console.log("Step 1 response:", step1Response);
              
              if (!step1Response) {
                throw new Error("No response received from step 1 save");
              }
              
              roNo = step1Response.roNo || step1Response.id || step1Response.insertId;

              if (!roNo) {
                throw new Error("Failed to get ID from step 1 response: " + JSON.stringify(step1Response));
              }
            } catch (step1Error) {
              console.error("Step 1 error:", step1Error);
              Alert.alert("Error", "Failed to save step 1 data: " + (step1Error.message || "Unknown error"));
              setIsSubmitting(false);
              return;
            }

            // Save step 2 data to the database with correct structure
            try {
              // Prepare bedrooms array
              const bedrooms = [];
              const numBedrooms = parseInt(formData.noOfBedrooms) || 0;

              if (numBedrooms >= 1) {
                bedrooms.push({
                  number: 1,
                  length: formData.bedroom1Length,
                  breadth: formData.bedroom1Breadth
                });
              }

              if (numBedrooms >= 2) {
                bedrooms.push({
                  number: 2,
                  length: formData.bedroom2Length,
                  breadth: formData.bedroom2Breadth
                });
              }

              if (numBedrooms >= 3) {
                bedrooms.push({
                  number: 3,
                  length: formData.bedroom3Length,
                  breadth: formData.bedroom3Breadth
                });
              }

              const step2Data = {
                roNo: roNo,
                facingDirection: formData.facingDirection,
                hallLength: formData.hallLength,
                hallBreadth: formData.hallBreadth,
                noOfBedrooms: formData.noOfBedrooms,
                kitchenLength: formData.kitchenLength,
                kitchenBreadth: formData.kitchenBreadth,
                noOfBathrooms: formData.noOfBathrooms,
                bathroom1Type: formData.bathroom1Type,
                bathroom2Type: formData.bathroom2Type,
                bathroom3Type: formData.bathroom3Type,
                bathroom1Access: formData.bathroom1Access,
                bathroom2Access: formData.bathroom2Access,
                bathroom3Access: formData.bathroom3Access,
                floorNo: formData.floorNo,
                parking2Wheeler: formData.parking2Wheeler,
                parking4Wheeler: formData.parking4Wheeler,
                bedrooms: bedrooms
              };

              console.log("Saving step 2 data:", step2Data);
              try {
                const { saveResidentialStep2 } = await import("../../screens/residential/logic/api");
                await saveResidentialStep2(step2Data);
                console.log("Step 2 saved successfully");

                try {
                  // Upload images to Cloudinary and save URLs in Aiven
                  const imagesToUpload = getSafeImagesArray(formData.images).slice(0, 7);
                  let uploadedImageUrls = [];
                  if (imagesToUpload.length > 0) {
                    const { uploadResidentialImages } = await import("../../screens/residential/logic/api");
                    const uploadResult = await uploadResidentialImages(roNo, imagesToUpload);
                    uploadedImageUrls = uploadResult?.images || [];
                  }

                  // Save step 3 data to the database
                  const step3Data = {
                    roNo: roNo,
                    advanceAmount: formData.advanceAmount,
                    monthlyRent: formData.rentAmount,
                    leaseAmount: formData.leaseAmount,
                    images: uploadedImageUrls,
                    rentalType: formData.rentalType,
                    paymentMethod
                  };

                  console.log("Saving step 3 data:", step3Data);
                  try {
                    const { saveResidentialStep3 } = await import("../../screens/residential/logic/api");
                    await saveResidentialStep3(step3Data);
                    console.log("Step 3 saved successfully");

                    // Show only one success message for house details saved
                    Alert.alert(
                      "Success",
                      "house details saved", // As per UI Feedback Messaging Strategy memory
                      [
                        {
                          text: "OK",
                          onPress: () => {
                            setPaymentModalVisible(false);
                            // Reset form and go back to previous screen instead of navigating forward
                            setFormData(initialFormData);
                            setStep(1);
                            navigation.goBack();
                          }
                        }
                      ]
                    );
                  } catch (step3Error) {
                    console.error("Step 3 error:", step3Error);
                    Alert.alert("Error", "Failed to save step 3 data: " + (step3Error.message || "Unknown error"));
                    setIsSubmitting(false);
                    return;
                  }
                } catch (step3Error) {
                  console.error("Step 3 error:", step3Error);
                  Alert.alert("Error", "Failed to save step 3 data: " + (step3Error.message || "Unknown error"));
                  setIsSubmitting(false);
                  return;
                }
              } catch (step2Error) {
                console.error("Step 2 error:", step2Error);
                Alert.alert("Error", "Failed to save step 2 data: " + (step2Error.message || "Unknown error"));
                setIsSubmitting(false);
                return;
              }
            } catch (step2Error) {
              console.error("Step 2 error:", step2Error);
              Alert.alert("Error", "Failed to save step 2 data: " + (step2Error.message || "Unknown error"));
              setIsSubmitting(false);
              return;
            }
          } catch (step1Error) {
            console.error("Step 1 error:", step1Error);
            Alert.alert("Error", "Failed to save step 1 data: " + (step1Error.message || "Unknown error"));
            setIsSubmitting(false);
            return;
          }
        } else {
          // For non-residential forms, show success message directly
        if (category === 'business') {
            try {
              // Save business step1
              const step1Data = {
                name: formData.name,
                doorNo: formData.doorNo,
                street: formData.street,
                pincode: formData.pincode,
                area: formData.area,
                city: formData.city,
                contactNo: formData.contactNo
              };

              const { saveBusinessStep1, saveBusinessStep2, saveBusinessStep3, uploadBusinessImages } = await import('../../screens/business/logic/api');
              const step1Response = await saveBusinessStep1(step1Data);
              
              if (!step1Response) {
                throw new Error("No response received from business step 1 save");
              }
              
              const boNo = step1Response.boNo || step1Response.id || step1Response.insertId;

              if (!boNo) {
                throw new Error('Failed to obtain business owner id from step1 response: ' + JSON.stringify(step1Response));
              }

              // Prepare and save step2
              const step2Data = {
                boNo,
                doorFacing: formData.doorFacing,
                propertyType: formData.propertyType,
                areaLength: formData.areaLength,
                areaBreadth: formData.areaBreadth,
                restroomAvailable: formData.restroomAvailable,
                parking2Wheeler: formData.parking2Wheeler,
                parking4Wheeler: formData.parking4Wheeler,
                floorNumber: formData.floorNumber
              };

              await saveBusinessStep2(step2Data);

              // Upload images to Cloudinary and save URLs in Aiven
              const imagesToUpload = getSafeImagesArray(formData.images).slice(0, 7);
              let uploadedImageUrls = [];
              if (imagesToUpload.length > 0) {
                const uploadResult = await uploadBusinessImages(boNo, imagesToUpload);
                uploadedImageUrls = uploadResult?.images || [];
              }

              // Save step3 details with Cloudinary image links
              const step3Data = {
                boNo,
                advanceAmount: formData.advanceAmount,
                monthlyRent: formData.rentAmount,
                leaseAmount: formData.leaseAmount,
                images: uploadedImageUrls,
                rentalType: formData.rentalType,
                paymentMethod
              };

              await saveBusinessStep3(step3Data);

              Alert.alert(
                'Success',
                successMessage,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      setPaymentModalVisible(false);
                      setFormData(initialFormData);
                      setStep(1);
                      navigation.goBack();
                    }
                  }
                ]
              );
            } catch (businessError) {
              console.error('Error saving business data:', businessError);
              Alert.alert('Error', 'Failed to save business data: ' + (businessError.message || 'Unknown error'));
              setIsSubmitting(false);
              return;
            }
          } else {
            Alert.alert(
              "Success",
              successMessage,
              [
                {
                  text: "OK",
                  onPress: () => {
                    // Reset form and go back to previous screen instead of navigating forward
                    setFormData(initialFormData);
                    setStep(1);
                    navigation.goBack();
                  }
                }
              ]
            );
          }
        }
      }
    } catch (error) {
      console.error("Unexpected error in form submission:", error);
      Alert.alert("Error", "An unexpected error occurred: " + (error.message || "Unknown error"));
      setIsSubmitting(false);
    } finally {
      // Reset submitting state
      setIsSubmitting(false);
    }
  };

  // For vehicles and machinery categories, we only show 2 steps
  const isVehiclesCategory = title === "Add Vehicle";
  const isMachineryCategory = title === "Add Machinery";
  const isTwoStepCategory = isVehiclesCategory || isMachineryCategory;
  const maxSteps = isTwoStepCategory ? 2 : 3;
  const ofs = getOwnerFormStyles(colors, dark);

  const renderCurrentStep = () => {
    try {
      if (step === 1) {
        return <Step1Address formData={formData} handleInputChange={handleStep1Change} errors={errors} onBlur={handleFieldBlur} colors={ofs.themeColors} dark={dark} category={category} />;
      }

      if (step === 2) {
        return <Step2Component formData={formData} handleInputChange={handleInputChange} colors={ofs.themeColors} dark={dark} />;
      }

      if (!isTwoStepCategory && step === 3) {
        return (
          <Step3PaymentImages
            formData={formData}
            handleInputChange={handleInputChange}
            handleImageSelect={handleImageSelection}
            handleRemoveImage={handleImageRemoval}
            colors={ofs.themeColors}
            dark={dark}
            category={category}
          />
        );
      }
      return null;
    } catch (renderError) {
      console.error(`[${title}] Form render crashed`, {
        category,
        step,
        formData,
        error: renderError?.message || renderError,
      });
      return (
        <View style={[categoryContentStyles.formContainer, { borderColor: colors.primary, backgroundColor: colors.card }]}>
          <Text style={[categoryContentStyles.formTitle, { color: colors.primary }]}>Something went wrong</Text>
          <Text style={{ color: colors.text, marginTop: 8 }}>
            We hit a form rendering issue on step {step}. Please go back and retry this step.
          </Text>
        </View>
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={ofs.screen}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0f213d" />

      <OwnerFormHeader
        title={title}
        step={step}
        maxSteps={maxSteps}
        dark={dark}
      />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={ofs.scrollContent}
      >
        <View style={ofs.formCenterWrap}>
          {renderCurrentStep()}

          <View style={ofs.formActionsRow}>
            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnOutline]}
              onPress={handleGoBack}
              disabled={isSubmitting}
            >
              <Text style={ofs.formActionBtnOutlineText}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[ofs.formActionBtn, ofs.formActionBtnPrimary]}
              onPress={() => step < maxSteps ? handleNextStep() : handleFormSubmit()}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={ofs.formActionBtnText}>
                  {step < maxSteps ? "Next" : "Submit"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {usesListingPayment && (
        <PaymentOptionsModal
          visible={paymentModalVisible}
          onCancel={() => setPaymentModalVisible(false)}
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
          colors={colors}
        />
      )}


    </KeyboardAvoidingView>
  );
};

export default BaseForm;
