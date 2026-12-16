import React from "react";
import OwnerFormCard from "../../shared/components/OwnerFormCard";
import OptionSelectField from "../../shared/components/OptionSelectField";
import DimensionOutlinedField from "../../shared/components/DimensionOutlinedField";
const Step2BusinessDetails = ({ formData, handleInputChange, colors, dark }) => {
  const doorFacingOptions = [
    { label: "North", value: "north" },
    { label: "South", value: "south" },
    { label: "East", value: "east" },
    { label: "West", value: "west" },
  ];

  const propertyTypeOptions = [
    { label: "Shop", value: "shop" },
    { label: "Warehouse", value: "warehouse" },
    { label: "Office", value: "office" },
    { label: "Showroom", value: "showroom" },
    { label: "Admin", value: "admin" },
  ];

  const floorOptions = [
    { label: "Ground", value: "ground" },
    { label: "1st", value: "1" },
    { label: "2nd", value: "2" },
    { label: "3rd", value: "3" },
  ];

  const yesNoOptions = [
    { label: "Yes", value: true },
    { label: "No", value: false },
  ];

  return (
    <OwnerFormCard
      title="Commercial Place Details"
      subtitle="Commercial space layout and facilities"
      colors={colors}
      dark={dark}
    >
        <OptionSelectField
          label="Door Facing *"
          options={doorFacingOptions}
          selectedValue={formData.doorFacing || ""}
          onSelect={(value) => handleInputChange("doorFacing", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

        <OptionSelectField
          label="Property Type *"
          options={propertyTypeOptions}
          selectedValue={formData.propertyType || ""}
          onSelect={(value) => handleInputChange("propertyType", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

        <DimensionOutlinedField
          label="Total Area"
          lengthField="areaLength"
          breadthField="areaBreadth"
          formData={formData}
          handleInputChange={handleInputChange}
          colors={colors}
          dark={dark}
          required
          collapsible
        />

        <OptionSelectField
          label="Restroom Available? *"
          options={yesNoOptions}
          selectedValue={formData.restroomAvailable}
          onSelect={(value) => handleInputChange("restroomAvailable", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

        <OptionSelectField
          label="2-Wheeler Parking? *"
          options={yesNoOptions}
          selectedValue={formData.parking2Wheeler}
          onSelect={(value) => handleInputChange("parking2Wheeler", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

        <OptionSelectField
          label="4-Wheeler Parking? *"
          options={yesNoOptions}
          selectedValue={formData.parking4Wheeler}
          onSelect={(value) => handleInputChange("parking4Wheeler", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

        <OptionSelectField
          label="Floor Number *"
          options={floorOptions}
          selectedValue={formData.floorNumber || ""}
          onSelect={(value) => handleInputChange("floorNumber", value)}
          colors={colors}
          dark={dark}
          collapsible
        />

      </OwnerFormCard>
  );
};

export default Step2BusinessDetails;
