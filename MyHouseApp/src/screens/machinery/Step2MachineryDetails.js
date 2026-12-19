import React from "react";
import { View, TouchableOpacity } from "react-native";
import { getOwnerFormStyles } from '../../styles/ownerFormStyles';
import OwnerFormCard from '../../shared/components/OwnerFormCard';
import OptionSelectField from '../../shared/components/OptionSelectField';
import MultiImagePickerSection from '../../shared/components/MultiImagePickerSection';
import { RentalTypeFields } from '../../shared/components/Step3PaymentImages';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '../../localization/components.js';



const PricingForm = ({ chargePerDay, chargePerKm, waitingChargePerHour, waitingChargePerNight, fixed, onChange, ofs }) => {
  return (
    <View>
      <Text style={ofs.label}>Charge per day</Text>
      <TextInput
        style={ofs.input}
        keyboardType="numeric"
        value={chargePerDay ?? ""}
        placeholderTextColor={ofs.colors.placeholder}
        onChangeText={(v) => onChange("chargePerDay", v)}
      />

      <Text style={ofs.label}>Charge per km</Text>
      <TextInput
        style={ofs.input}
        keyboardType="numeric"
        value={chargePerKm ?? ""}
        placeholderTextColor={ofs.colors.placeholder}
        onChangeText={(v) => onChange("chargePerKm", v)}
      />

      <Text style={ofs.label}>Waiting charge per hour</Text>
      <TextInput
        style={ofs.input}
        keyboardType="numeric"
        value={waitingChargePerHour ?? ""}
        placeholderTextColor={ofs.colors.placeholder}
        onChangeText={(v) => onChange("waitingChargePerHour", v)}
      />

      <Text style={ofs.label}>Waiting charge per night</Text>
      <TextInput
        style={ofs.input}
        keyboardType="numeric"
        value={waitingChargePerNight ?? ""}
        placeholderTextColor={ofs.colors.placeholder}
        onChangeText={(v) => onChange("waitingChargePerNight", v)}
      />

      <Text style={ofs.label}>Fixed</Text>
      <View style={ofs.radioRow}>
        <TouchableOpacity onPress={() => onChange("fixed", "yes")}>
          <Text style={fixed === 'yes' ? [ofs.radioActive, ofs.radioTextActive] : [ofs.radio, ofs.radioText]}>
            Yes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onChange("fixed", "no")}>
          <Text style={fixed === 'no' ? [ofs.radioActive, ofs.radioTextActive] : [ofs.radio, ofs.radioText]}>
            No
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};



const Step2MachineryDetails = ({ formData, handleInputChange, colors, dark }) => {
  const ofs = getOwnerFormStyles(colors, dark);
  // Initialize machinery array if not present
  const machinery = formData.machinery || [{ id: 1, type: "", name: "", model: "" }];
  const images = Array.isArray(formData.images) ? formData.images : [];

  const handleAddImages = (pickedUris) => {
    const updatedImages = [...images, ...pickedUris].slice(0, 7);
    handleInputChange("images", updatedImages);
  };

  const handleRemoveImage = (index) => {
    const updatedImages = images.filter((_, i) => i !== index);
    handleInputChange("images", updatedImages);
  };
  
  // Function to add a new machinery
  const addMachinery = () => {
    const newMachinery = {
      id: Date.now(),
      type: "",
      name: "",
      model: ""
    };
    const updatedMachinery = [...machinery, newMachinery];
    handleInputChange("machinery", updatedMachinery);
  };

  // Function to update a specific machinery
  const updateMachinery = (id, field, value) => {
    const updatedMachinery = machinery.map(mach => {
      if (mach.id === id) {
        return { ...mach, [field]: value };
      }
      return mach;
    });
    handleInputChange("machinery", updatedMachinery);
  };

  // Function to remove a machinery
  const removeMachinery = (id) => {
    if (machinery.length > 1) {
      const updatedMachinery = machinery.filter(mach => mach.id !== id);
      handleInputChange("machinery", updatedMachinery);
    }
  };
  
  // Define options
  const machineryTypeOptions = [
    { label: "Excavator", value: "excavator" },
    { label: "Bulldozer", value: "bulldozer" },
    { label: "Crane", value: "crane" },
    { label: "Loader", value: "loader" },
    { label: "Tractor", value: "tractor" },
    { label: "Generator", value: "generator" }
  ];

  return (
    <OwnerFormCard
      title="Machinery Details"
      subtitle="Equipment, pricing and photos"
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

        {machinery.map((mach, index) => (
          <View key={mach.id} style={ofs.itemCard}>
            <Text style={ofs.itemCardTitle}>Machinery {index + 1}</Text>
            
            <OptionSelectField
              label="Machinery Type *"
              options={machineryTypeOptions}
              selectedValue={mach.type || ""}
              onSelect={(value) => updateMachinery(mach.id, "type", value)}
              colors={colors}
            />

            {/* Machinery Name */}
            <Text style={ofs.label}>Machinery Name *</Text>
            <TextInput
              style={ofs.input}
              value={mach.name || ""}
              onChangeText={(value) => updateMachinery(mach.id, "name", value)}
              placeholder="Enter machinery name"
              placeholderTextColor={ofs.colors.placeholder}
            />

            <Text style={ofs.label}>Machinery Model *</Text>
            <TextInput
              style={ofs.input}
              value={mach.model || ""}
              onChangeText={(value) => updateMachinery(mach.id, "model", value)}
              placeholder="Enter machinery model"
              placeholderTextColor={ofs.colors.placeholder}
            />

            <View style={ofs.pricingCard}>
              <Text style={ofs.pricingHeading}>Pricing Details</Text>
              <PricingForm
                chargePerDay={formData.chargePerDay}
                chargePerKm={formData.chargePerKm}
                waitingChargePerHour={formData.waitingChargePerHour}
                waitingChargePerNight={formData.waitingChargePerNight}
                fixed={formData.fixed || 'no'}
                onChange={(key, value) => handleInputChange(key, value)}
                ofs={ofs}
              />
            </View>

            {machinery.length > 1 && (
              <TouchableOpacity style={ofs.removeItemButton} onPress={() => removeMachinery(mach.id)}>
                <Text style={ofs.removeItemButtonText}>Remove Machinery</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        
        <View style={ofs.divider} />

        <MultiImagePickerSection
          title="Machinery Images *"
          subtitle="Upload minimum 4 and maximum 7 images of your machinery."
          images={images}
          maxImages={7}
          onAddImages={handleAddImages}
          onRemoveImage={handleRemoveImage}
          colors={colors}
          dark={dark}
        />

        <TouchableOpacity style={ofs.addItemButton} onPress={addMachinery}>
          <Text style={ofs.addItemButtonText}>Add Another Machinery</Text>
        </TouchableOpacity>
      </OwnerFormCard>
  );
};

export default Step2MachineryDetails;
