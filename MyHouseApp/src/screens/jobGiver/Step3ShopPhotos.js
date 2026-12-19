import React from "react";

import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OwnerFormCard from "../../shared/components/OwnerFormCard";
import OwnerFormField from "../../shared/components/OwnerFormField";
import OptionSelectField from "../../shared/components/OptionSelectField";
import { SingleImagePickerSlot } from "../../shared/components/MultiImagePickerSection";
import { LocalizedText as Text } from '../../localization/components.js';

const salaryOptions = [
  { label: "Work based", value: "work_based" },
  { label: "≤10K", value: "upto_10k" },
  { label: "10K-20K", value: "10k_to_20k" },
  { label: ">20K", value: "above_20k" },
];

const Step3ShopPhotos = ({ formData, handleInputChange, colors, dark }) => {
  const ofs = getOwnerFormStyles(colors, dark);

  return (
    <OwnerFormCard
      title="Page 3"
      subtitle="Salary, skills & photos"
      colors={colors}
      dark={dark}
    >
      <OptionSelectField
        label="Salary Offering Per Month *"
        options={salaryOptions}
        selectedValue={formData.salaryOffering || ""}
        onSelect={(value) => handleInputChange("salaryOffering", value)}
        colors={colors}
        dark={dark}
        collapsible
      />
      <OwnerFormField
        label="Other Skills"
        value={formData.otherSkills}
        onChangeText={(value) => handleInputChange("otherSkills", value)}
        placeholder="Any other skills required..."
        multiline
        colors={colors}
        dark={dark}
      />
      <Text style={[ofs.sectionBlockTitle, { marginTop: 10, marginBottom: 4 }]}>Photos of Shop</Text>
      <SingleImagePickerSlot
        label="Shop Photo *"
        helperText="Shop photo is required so job seekers can recognize your shop."
        uri={formData.shopPhoto1}
        onChangeUri={(uri) => handleInputChange("shopPhoto1", uri)}
        colors={colors}
        dark={dark}
      />
    </OwnerFormCard>
  );
};

export default Step3ShopPhotos;
