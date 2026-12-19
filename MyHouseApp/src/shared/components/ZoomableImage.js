import React, { useState } from 'react';
import { Dimensions, Image, Modal, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import ImageView from 'react-native-image-viewing';
import { LocalizedText as Text } from '../../localization/components.js';

export default function ZoomableImage({ source, style, resizeMode, ...imageProps }) {
  const [visible, setVisible] = useState(false);
  const uri = typeof source === 'string' ? source : source?.uri;

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="View image full screen"
        activeOpacity={1}
        disabled={!uri}
        onPress={() => setVisible(true)}
        style={style}
      >
        <Image
          {...imageProps}
          source={source}
          resizeMode={resizeMode}
          style={[StyleSheet.absoluteFillObject, style]}
        />
      </TouchableOpacity>

      {uri && visible && (Platform.OS === 'web' ? (
        <Modal
          visible={visible}
          transparent
          animationType="fade"
          onRequestClose={() => setVisible(false)}
        >
          <View style={styles.backdrop}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Close image"
              style={styles.closeButton}
              onPress={() => setVisible(false)}
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <Image
              source={{ uri }}
              style={{
                width: Dimensions.get('window').width,
                height: Dimensions.get('window').height,
              }}
              resizeMode="contain"
            />
          </View>
        </Modal>
      ) : (
        <ImageView
          images={[{ uri }]}
          imageIndex={0}
          visible={visible}
          onRequestClose={() => setVisible(false)}
          presentationStyle="overFullScreen"
          animationType="fade"
          swipeToCloseEnabled
          doubleTapToZoomEnabled
          backgroundColor="#000000"
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
    padding: 10,
  },
  closeText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '600',
  },
});
