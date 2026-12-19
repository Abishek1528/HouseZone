import React from 'react';
import { View, TouchableOpacity, Keyboard } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getOwnerFormStyles } from '../../styles/ownerFormStyles';
import ZoomableImage from './ZoomableImage';
import { LocalizedText as Text, LocalizedAlert as Alert } from '../../localization/components.js';

const requestPickerPermission = async (source) => {
  const result =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!result.granted) {
    Alert.alert('Permission Denied', `Please enable ${source} access in settings.`);
    return false;
  }
  return true;
};

const launchPicker = async (source, { allowsMultiple = false, selectionLimit = 1 } = {}) => {
  const allowed = await requestPickerPermission(source);
  if (!allowed) return [];

  try {
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
            allowsMultipleSelection: allowsMultiple,
            ...(allowsMultiple ? { selectionLimit } : {}),
          });

    const isCanceled = result?.canceled ?? result?.cancelled ?? true;
    if (isCanceled) return [];

    const assets = Array.isArray(result.assets)
      ? result.assets
      : result.uri
        ? [{ uri: result.uri }]
        : [];
    return assets.map((img) => img?.uri ?? img).filter((u) => typeof u === 'string' && u);
  } catch (err) {
    console.error('Image picker error:', err);
    Alert.alert('Error', 'Failed to pick image: ' + (err?.message || 'Unknown error'));
    return [];
  }
};

/**
 * Multi-image picker section (used by Residential, Business, Vehicles, Machinery).
 */
export const MultiImagePickerSection = ({
  title,
  subtitle,
  images = [],
  maxImages = 7,
  onAddImages,
  onRemoveImage,
  colors,
  dark,
}) => {
  const ofs = getOwnerFormStyles(colors, dark);
  const safeImages = Array.isArray(images) ? images : [];

  const handlePick = async (source) => {
    Keyboard.dismiss();
    const remainingSlots = maxImages - safeImages.length;
    if (remainingSlots <= 0) return;
    const picked = await launchPicker(source, {
      allowsMultiple: source !== 'camera',
      selectionLimit: remainingSlots,
    });
    if (picked.length > 0) {
      onAddImages(picked);
    }
  };

  return (
    <View>
      <Text style={ofs.sectionBlockTitle}>{title}</Text>
      {subtitle ? (
        <Text style={[ofs.subtitle, { textAlign: 'left', marginBottom: 12 }]}>
          {subtitle}
        </Text>
      ) : null}

      <View style={ofs.imageActionsRow}>
        <TouchableOpacity
          style={ofs.buttonPrimary}
          onPress={() => handlePick('camera')}
          disabled={safeImages.length >= maxImages}
        >
          <Text style={ofs.buttonText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={ofs.buttonPrimary}
          onPress={() => handlePick('gallery')}
          disabled={safeImages.length >= maxImages}
        >
          <Text style={ofs.buttonText}>Choose Images</Text>
        </TouchableOpacity>
      </View>

      <View style={ofs.imageGrid}>
        {safeImages.map((uri, index) => (
          <View key={`${uri}-${index}`} style={ofs.imageThumbWrap}>
            <ZoomableImage source={{ uri }} style={ofs.imageThumb} />
            <TouchableOpacity
              style={ofs.imageRemoveBtn}
              onPress={() => onRemoveImage(index)}
            >
              <Text style={ofs.imageRemoveText}>Remove</Text>
            </TouchableOpacity>
          </View>
        ))}

        {safeImages.length < maxImages && (
          <View style={ofs.imageThumbWrap}>
            <TouchableOpacity style={ofs.imageAddBox} onPress={() => handlePick('gallery')}>
              <Text style={ofs.imageAddPlus}>+</Text>
              <Text style={ofs.imageAddLabel}>Add Image</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Text style={ofs.imageCount}>
        {safeImages.length} / {maxImages} images selected
      </Text>
    </View>
  );
};

/**
 * Single-image picker slot (used by Job Giver shop photo and Job Seeker profile picture).
 */
export const SingleImagePickerSlot = ({
  label,
  helperText,
  uri,
  onChangeUri,
  colors,
  dark,
}) => {
  const ofs = getOwnerFormStyles(colors, dark);

  const handlePick = async (source) => {
    const picked = await launchPicker(source, { allowsMultiple: false });
    if (picked[0]) {
      onChangeUri(picked[0]);
    }
  };

  return (
    <View style={{ marginBottom: 20, marginTop: 10 }}>
      <Text style={ofs.sectionBlockTitle}>{label}</Text>
      {uri ? (
        <View style={ofs.imageThumbWrap}>
          <ZoomableImage source={{ uri }} style={[ofs.imageThumb, { width: '100%', height: 180 }]} />
          <TouchableOpacity
            style={ofs.imageRemoveBtn}
            onPress={() => onChangeUri('')}
          >
            <Text style={ofs.imageRemoveText}>Remove</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={ofs.imageActionsRow}>
          <TouchableOpacity
            style={ofs.buttonPrimary}
            onPress={() => handlePick('camera')}
          >
            <Text style={ofs.buttonText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ofs.buttonPrimary}
            onPress={() => handlePick('gallery')}
          >
            <Text style={ofs.buttonText}>Choose Photo</Text>
          </TouchableOpacity>
        </View>
      )}
      {!uri && helperText ? (
        <Text style={[ofs.subtitle, { textAlign: 'left', marginTop: 6 }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

export default MultiImagePickerSection;
