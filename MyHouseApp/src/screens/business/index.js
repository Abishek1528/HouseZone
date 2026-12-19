import React from "react";

import BaseForm from '../../shared/components/BaseForm';
import Step2BusinessDetailsComponent from './Step2BusinessDetails';
import { initialFormData } from './logic/mainLogic';
import { LocalizedAlert as Alert } from '../../localization/components.js';

// Custom validation for business form
const validateBusinessForm = (formData) => {
  // Validate Step 2 business fields
  if (!formData.doorFacing || !formData.propertyType || !formData.areaLength || 
      !formData.areaBreadth || formData.floorNumber === "" ||
      typeof formData.restroomAvailable !== "boolean" ||
      typeof formData.parking2Wheeler !== "boolean" ||
      typeof formData.parking4Wheeler !== "boolean") {
    const labels = {
      doorFacing: "Door Facing", propertyType: "Property Type", areaLength: "Area Length",
      areaBreadth: "Area Breadth", floorNumber: "Floor Number",
      restroomAvailable: "Restroom Available", parking2Wheeler: "2-Wheeler Parking",
      parking4Wheeler: "4-Wheeler Parking",
    };
    const missing = Object.keys(labels).filter((field) =>
      field.startsWith("parking") || field === "restroomAvailable"
        ? typeof formData[field] !== "boolean"
        : !formData[field]
    );
    Alert.alert("Validation Error", `Please fill: ${missing.map((field) => labels[field]).join(", ")}`);
    return false;
  }

  // Validate numeric fields
  if (isNaN(formData.areaLength) || isNaN(formData.areaBreadth) || parseFloat(formData.areaLength) <= 0 || parseFloat(formData.areaBreadth) <= 0) {
    Alert.alert("Validation Error", "Length and breadth must be positive numbers");
    return false;
  }

  return true;
};

export default function AddBusiness() {
  return (
    <BaseForm
      title="Add Business"
      step2Component={Step2BusinessDetailsComponent}
      initialFormData={initialFormData}
      validationFunction={validateBusinessForm}
      successMessage="Details added successfully! We will contact you within 24 hours from cdmlifehub and your details will be displayed."
      navigationTarget="Business"
      category="business"
    />
  );
}