import React, { useState } from "react";
import { View } from "react-native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import OutlinedFieldShell from "./OutlinedFieldShell";
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '../../localization/components.js';

const OwnerFormField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  maxLength,
  colors,
  dark,
  multiline = false,
  editable = true,
  compact = false,
  error = null,
  onBlur,
  inputRef,
  returnKeyType,
  onSubmitEditing,
}) => {
  const ofs = getOwnerFormStyles(colors, dark);
  const [focused, setFocused] = useState(false);
  const hasValue = value != null && String(value).length > 0;
  const floated = focused || hasValue;

  const handleBlur = () => {
    setFocused(false);
    if (onBlur) {
      onBlur();
    }
  };

  return (
    <View>
      <OutlinedFieldShell
        label={label}
        dark={dark}
        floated={floated}
        filled={hasValue}
        contentMode="input"
        compact={compact}
        error={!!error}
      >
        <TextInput
          ref={inputRef}
          style={[
            ofs.outlinedInput,
            compact && ofs.outlinedInputCompact,
            floated && ofs.outlinedInputActive,
            hasValue && ofs.outlinedInputFilled,
            multiline && ofs.outlinedInputMultiline,
            !editable && ofs.outlinedInputDisabled,
            styles.input,
            compact && styles.inputCompact,
          ]}
          placeholder={floated ? placeholder || "" : ""}
          placeholderTextColor={ofs.colors.placeholder}
          value={value ?? ""}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          maxLength={maxLength}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          blurOnSubmit={returnKeyType === "next" ? false : undefined}
          multiline={multiline}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          textAlignVertical={multiline ? "top" : "center"}
          underlineColorAndroid="transparent"
        />
      </OutlinedFieldShell>
      {error && (
        <Text style={[styles.errorText, { color: "#ef4444" }]}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = {
  input: {
    width: "100%",
    minHeight: 32,
    paddingVertical: 4,
  },
  inputCompact: {
    minHeight: 28,
    paddingVertical: 2,
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
};

export default OwnerFormField;
