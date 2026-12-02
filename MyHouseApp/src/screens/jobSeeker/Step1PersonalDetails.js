import React from "react";
import OwnerFormField from "../../shared/components/OwnerFormField";
import OwnerFormCard from "../../shared/components/OwnerFormCard";
import OptionSelectField from "../../shared/components/OptionSelectField";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import { sanitizePhoneInput } from "../../shared/utils/phoneInput";

const genderOptions = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Other", value: "other" },
];

const Step1PersonalDetails = ({ formData, handleInputChange, errors, onBlur, colors, dark }) => {
  const ofs = getOwnerFormStyles(colors, dark);

  return (
    <OwnerFormCard
      title="Personal Details"
      subtitle="Your basic personal information"
      colors={colors}
      dark={dark}
    >
      <OwnerFormField
        label="Full Name *"
        value={formData.fullName}
        onChangeText={(value) => handleInputChange("fullName", value)}
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Mobile Number *"
        value={formData.mobileNumber}
        onChangeText={(value) => handleInputChange("mobileNumber", sanitizePhoneInput(value))}
        onBlur={() => onBlur("mobileNumber", formData.mobileNumber)}
        keyboardType="phone-pad"
        maxLength={10}
        error={errors.mobileNumber}
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Age *"
        value={formData.age}
        onChangeText={(value) => handleInputChange("age", value.replace(/\D/g, "").slice(0, 3))}
        keyboardType="numeric"
        maxLength={3}
        colors={colors}
        dark={dark}
      />
      <OptionSelectField
        label="Gender *"
        options={genderOptions}
        selectedValue={formData.gender || ""}
        onSelect={(value) => handleInputChange("gender", value)}
        colors={colors}
        dark={dark}
        collapsible
      />
      <OwnerFormField
        label="Street *"
        value={formData.street}
        onChangeText={(value) => handleInputChange("street", value)}
        placeholder="Enter your street / road / lane"
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Area/Village *"
        value={formData.area}
        onChangeText={(value) => handleInputChange("area", value)}
        placeholder="Enter your area / village"
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Town/City *"
        value={formData.city}
        onChangeText={(value) => handleInputChange("city", value)}
        placeholder="Enter your town or city"
        colors={colors}
        dark={dark}
      />
      <OwnerFormField
        label="Aadhar Number"
        value={formData.aadharNumber}
        onChangeText={(value) => {
          const sanitized = value.replace(/\D/g, "").slice(0, 12);
          handleInputChange("aadharNumber", sanitized);
        }}
        onBlur={() => onBlur("aadharNumber", formData.aadharNumber)}
        keyboardType="numeric"
        maxLength={12}
        error={errors.aadharNumber}
        colors={colors}
        dark={dark}
      />
    </OwnerFormCard>
  );
};

export default Step1PersonalDetails;
