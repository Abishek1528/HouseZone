import React from "react";
import { View } from "react-native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormCard from "./OwnerFormCard";
import OwnerFormField from "./OwnerFormField";
import OptionSelectField from "./OptionSelectField";
import MultiImagePickerSection from "./MultiImagePickerSection";
import { LocalizedText as Text } from '../../localization/components.js';

const RENTAL_TYPES = [
  { label: "Rental", value: "rental" },
  { label: "Lease", value: "lease" },
];

export const RentalTypeFields = ({ formData, handleInputChange, colors, dark }) => {
  const ofs = getOwnerFormStyles(colors, dark);

  return (
    <>
      <View style={ofs.infoBox}>
        <Text style={ofs.infoTitle}>Choose your rental type</Text>
        <OptionSelectField
          options={RENTAL_TYPES}
          selectedValue={formData.rentalType}
          onSelect={(value) => handleInputChange("rentalType", value)}
          colors={colors}
          dark={dark}
        />
      </View>

      {formData.rentalType === "rental" && (
        <>
          <OwnerFormField
            label="Advance Amount (₹) *"
            placeholder="Advance Amount"
            value={formData.advanceAmount}
            onChangeText={(value) => handleInputChange("advanceAmount", value)}
            keyboardType="numeric"
            colors={colors}
            dark={dark}
          />
          <OwnerFormField
            label="Monthly Rent (₹) *"
            placeholder="Monthly Rent"
            value={formData.rentAmount}
            onChangeText={(value) => handleInputChange("rentAmount", value)}
            keyboardType="numeric"
            colors={colors}
            dark={dark}
          />
        </>
      )}

      {formData.rentalType === "lease" && (
        <OwnerFormField
          label="Lease Amount (₹) *"
          placeholder="Lease Amount"
          value={formData.leaseAmount}
          onChangeText={(value) => handleInputChange("leaseAmount", value)}
          keyboardType="numeric"
          colors={colors}
          dark={dark}
        />
      )}
    </>
  );
};

const getStep3Labels = (category) => {
  if (category === "residential") {
    return {
      cardTitle: "Rent/Lease Details",
      cardSubtitle: "Pricing and residential house photos",
      imagesTitle: "Residential House Images *",
      imagesSubtitle: "Upload minimum 4 and maximum 7 images of your residential house.",
    };
  }
  if (category === "business") {
    return {
      cardTitle: "Rent/Lease Details",
      cardSubtitle: "Pricing and commercial place photos",
      imagesTitle: "Commercial Place Images *",
      imagesSubtitle: "Upload minimum 4 and maximum 7 images of your commercial place.",
    };
  }
  return {
    cardTitle: "Payment Details",
    cardSubtitle: "Pricing and property photos",
    imagesTitle: "Property Images *",
    imagesSubtitle: "Upload minimum 4 and maximum 7 images of your property.",
  };
};

const Step3PaymentImages = ({
  formData,
  handleInputChange,
  handleImageSelect,
  handleRemoveImage,
  colors,
  dark,
  category,
}) => {
  const ofs = getOwnerFormStyles(colors, dark);
  const labels = getStep3Labels(category);

  const images = Array.isArray(formData?.images) ? formData.images : [];

  return (
    <OwnerFormCard
      title={labels.cardTitle}
      subtitle={labels.cardSubtitle}
      colors={colors}
      dark={dark}
    >
      <RentalTypeFields
        formData={formData}
        handleInputChange={handleInputChange}
        colors={colors}
        dark={dark}
      />

      <View style={ofs.divider} />

      <MultiImagePickerSection
        title={labels.imagesTitle}
        subtitle={labels.imagesSubtitle}
        images={images}
        maxImages={7}
        onAddImages={handleImageSelect}
        onRemoveImage={handleRemoveImage}
        colors={colors}
        dark={dark}
      />
    </OwnerFormCard>
  );
};

export default Step3PaymentImages;
