import React, { useEffect, useState } from "react";
import OwnerFormField from "./OwnerFormField";
import OwnerFormCard from "./OwnerFormCard";
import OptionSelectField from "./OptionSelectField";
import { sanitizePhoneInput } from "../utils/phoneInput";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';
const DEFAULT_AREA_OPTIONS = [
  { label: "Vandigate", value: "Vandigate" },
  { label: "Ammapettai", value: "Ammapettai" },
  { label: "Omakulam", value: "Omakulam" },
  { label: "Anamalai Nagar", value: "Anamalai Nagar" },
  { label: "Chidambaram Town", value: "Chidambaram Town" },
];

const getStep1Titles = (category) => {
  if (category === "residential") {
    return {
      title: "Residential Address",
      subtitle: "Owner contact and residential property location",
      nameLabel: "Name of the Person *",
      areaLabel: "Area/Village *",
      cityLabel: "City/Town *",
    };
  }
  if (category === "business") {
    return {
      title: "Commercial place Address",
      subtitle: "Owner contact and commercial property location",
      nameLabel: "Name of the Owner *",
      areaLabel: "Area/Village *",
      cityLabel: "City/Town *",
    };
  }
  return {
    title: "Address Information",
    subtitle: "Owner contact and property location",
    nameLabel: "Name of the Person *",
    areaLabel: "Area *",
    cityLabel: "City *",
  };
};

const Step1Address = ({ formData, handleInputChange, errors, onBlur, colors, dark, category }) => {
  const labels = getStep1Titles(category);
  const [areaOptions, setAreaOptions] = useState(DEFAULT_AREA_OPTIONS);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/form-options/${category || 'residential'}/area`)
      .then((response) => response.ok ? response.json() : [])
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setAreaOptions(data.map((item) => ({
          label: item.name || item.label || item.value,
          value: item.name || item.label || item.value,
        })).filter((item) => item.value));
      })
      .catch(() => {
        if (active) setAreaOptions(DEFAULT_AREA_OPTIONS);
      });
    return () => { active = false; };
  }, [category]);

  return (
    <OwnerFormCard
      title={labels.title}
      subtitle={labels.subtitle}
      colors={colors}
      dark={dark}
    >
      <OwnerFormField
        label={labels.nameLabel}
        value={formData.name}
        onChangeText={(value) => handleInputChange("name", value)}
        placeholder=""
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label={labels.cityLabel}
        value={formData.city}
        onChangeText={(value) => handleInputChange("city", value)}
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Door No *"
        value={formData.doorNo}
        onChangeText={(value) => handleInputChange("doorNo", value)}
        keyboardType="default"
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Street/Nagar *"
        value={formData.street}
        onChangeText={(value) => handleInputChange("street", value)}
        colors={colors}
        dark={dark}
      />
    <OptionSelectField
      label={labels.areaLabel}
      options={areaOptions}
      selectedValue={formData.area || ""}
      onSelect={(value) => handleInputChange("area", value)}
      colors={colors}
      dark={dark}
      collapsible
    />
      <OwnerFormField
        label="Pincode *"
        value={formData.pincode}
        onChangeText={(value) => handleInputChange("pincode", value.replace(/\D/g, ""))}
        onBlur={() => onBlur("pincode", formData.pincode)}
        keyboardType="numeric"
        maxLength={6}
        error={errors.pincode}
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Contact No *"
        value={formData.contactNo}
        onChangeText={(value) => handleInputChange("contactNo", sanitizePhoneInput(value))}
        onBlur={() => onBlur("contactNo", formData.contactNo)}
        keyboardType="phone-pad"
        maxLength={10}
        error={errors.contactNo}
        colors={colors}
        dark={dark}
      />
    </OwnerFormCard>
  );
};

export default Step1Address;
