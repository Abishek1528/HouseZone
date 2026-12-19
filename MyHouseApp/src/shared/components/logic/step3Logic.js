import { LocalizedAlert as Alert } from '../../../localization/components.js';


// Step 3 Initial Data
export const step3InitialData = {
  rentalType: "",
  advanceAmount: "",
  rentAmount: "",
  leaseAmount: "",
  images: [],
};

// ======================================================
// ✅ Add Image Function (supports single URI or array of URIs)
// ======================================================
export const handleImageSelect = (formData, setFormData) => (imageUris) => {
  const incoming = Array.isArray(imageUris) ? imageUris : [imageUris];
  const validIncoming = incoming.filter((u) => typeof u === "string" && u);
  if (validIncoming.length === 0) return;

  setFormData((prev) => {
    const currentImages = Array.isArray(prev.images) ? prev.images : [];
    if (currentImages.length >= 7) {
      Alert.alert("Error", "You can only add up to 7 images.");
      return prev;
    }
    const updatedImages = [...currentImages, ...validIncoming].slice(0, 7);
    return {
      ...prev,
      images: updatedImages,
    };
  });
};

// ======================================================
// ✅ Remove Image Function
// ======================================================
export const handleRemoveImage = (formData, setFormData) => (index) => {
  setFormData((prev) => {
    const currentImages = Array.isArray(prev.images) ? prev.images : [];
    return {
      ...prev,
      images: currentImages.filter((_, i) => i !== index),
    };
  });
};
