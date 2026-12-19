import React from "react";

import BaseForm from '../../shared/components/BaseForm';
import Step2VehiclesDetailsComponent from './Step2VehiclesDetails';
import { initialFormData } from './logic/mainLogic';
import { LocalizedAlert as Alert } from '../../localization/components.js';

// Custom validation for vehicles form - modified to work with combined step2
const validateVehiclesForm = (formData) => {
  // Validate Step 1 fields
  if (!formData.name || !formData.doorNo || !formData.street || !formData.pincode || 
      !formData.area || !formData.city || !formData.contactNo) {
    const labels = { name: "Name", doorNo: "Door Number", street: "Street", pincode: "Pincode", area: "Area", city: "City", contactNo: "Contact Number" };
    const missing = Object.keys(labels).find((field) => !formData[field]);
    Alert.alert("Validation Error", `Please fill: ${labels[missing]}`);
    return false;
  }

  // Validate image requirements
  if (!formData.images || formData.images.length < 4 || formData.images.length > 7) {
    Alert.alert("Validation Error", "Please upload between 4 and 7 images");
    return false;
  }
  
  // Validate vehicles data
  if (!formData.vehicles || formData.vehicles.length === 0) {
    Alert.alert("Validation Error", "Please add at least one vehicle");
    return false;
  }

  // Validate each vehicle
  for (let i = 0; i < formData.vehicles.length; i++) {
    const vehicle = formData.vehicles[i];
    if (!vehicle.type || !vehicle.name || !vehicle.model || !vehicle.seatCapacity || 
        !vehicle.fuelType) {
      const missing = [
        ["type", "Type"], ["name", "Name"], ["model", "Model"],
        ["seatCapacity", "Seat Capacity"], ["fuelType", "Fuel Type"],
      ].find(([key]) => !vehicle[key]);
      Alert.alert("Validation Error", `Please fill: Vehicle ${i + 1} ${missing[1]}`);
      return false;
    }
  }

  return true;
};

export default function AddVehicles() {
  return (
    <BaseForm
      title="Add Vehicle"
      step2Component={Step2VehiclesDetailsComponent}
      initialFormData={initialFormData}
      validationFunction={validateVehiclesForm}
      successMessage="Vehicle details added successfully!"
      navigationTarget="Vehicles"
      category="vehicles"
    />
  );
}