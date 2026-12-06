import React from "react";
import { View, Text } from "react-native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormCard from "./OwnerFormCard";
import OwnerFormField from "./OwnerFormField";
import OptionSelectField from "./OptionSelectField";
import MultiImagePickerSection from "./MultiImagePickerSection";

const RESIDENTIAL_RENTAL_TYPES = [
  { label: "Rental", value: "rental" },
  { label: "Lease", value: "lease" },
];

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

  const hasLeaseAmount =
    formData.leaseAmount &&
    !isNaN(parseFloat(formData.leaseAmount)) &&
    parseFloat(formData.leaseAmount) > 0;
  const hasAdvanceAmount =
    formData.advanceAmount &&
    !isNaN(parseFloat(formData.advanceAmount)) &&
    parseFloat(formData.advanceAmount) > 0;
  const hasRentAmount =
    formData.rentAmount &&
    !isNaN(parseFloat(formData.rentAmount)) &&
    parseFloat(formData.rentAmount) > 0;

  const bothAdvanceAndRentFilled = hasAdvanceAmount && hasRentAmount;
  const advanceAndRentDisabled = hasLeaseAmount;
  const leaseDisabled = bothAdvanceAndRentFilled;
  const isResidential = category === "residential";

  return (
    <OwnerFormCard
      title={labels.cardTitle}
      subtitle={labels.cardSubtitle}
      colors={colors}
      dark={dark}
    >
      {isResidential ? (
        <>
          <View style={ofs.infoBox}>
            <Text style={ofs.infoTitle}>Choose your rental type</Text>
            <OptionSelectField
              options={RESIDENTIAL_RENTAL_TYPES}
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
      ) : (
        <>
          <View style={ofs.infoBox}>
            <Text style={ofs.infoTitle}>Choose Payment Option</Text>
            <Text style={ofs.infoText}>
              <Text style={{ fontWeight: "bold" }}>Option 1:</Text> Fill Advance Amount & Monthly Rent (Lease will be disabled)
            </Text>
            <Text style={[ofs.infoText, { marginTop: 6 }]}>
              <Text style={{ fontWeight: "bold" }}>Option 2:</Text> Fill Lease Amount (Advance & Rent will be disabled)
            </Text>
          </View>

          <OwnerFormField
            label={`Advance Amount (₹) ${advanceAndRentDisabled ? "(Disabled)" : "*"}`}
            placeholder="Advance Amount"
            value={formData.advanceAmount}
            onChangeText={(value) => {
              if (!advanceAndRentDisabled) handleInputChange("advanceAmount", value);
            }}
            keyboardType="numeric"
            editable={!advanceAndRentDisabled}
            colors={colors}
            dark={dark}
          />

          <OwnerFormField
            label={`Monthly Rent (₹) ${advanceAndRentDisabled ? "(Disabled)" : "*"}`}
            placeholder="Monthly Rent"
            value={formData.rentAmount}
            onChangeText={(value) => {
              if (!advanceAndRentDisabled) handleInputChange("rentAmount", value);
            }}
            keyboardType="numeric"
            editable={!advanceAndRentDisabled}
            colors={colors}
            dark={dark}
          />

          <OwnerFormField
            label={`Lease Amount (₹) ${leaseDisabled ? "(Disabled)" : ""}`}
            placeholder="Lease Amount"
            value={formData.leaseAmount}
            onChangeText={(value) => {
              if (!leaseDisabled) handleInputChange("leaseAmount", value);
            }}
            keyboardType="numeric"
            editable={!leaseDisabled}
            colors={colors}
            dark={dark}
          />
        </>
      )}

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
