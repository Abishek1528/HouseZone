import React from "react";
import { Alert as NativeAlert, StyleSheet, Text as NativeText, TextInput as NativeTextInput } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { translate } from "./translations";

const translateChildren = (children) =>
  React.Children.map(children, (child) =>
    typeof child === "string" ? translate(child) : child
  );

const scaleTamilTextStyle = (style, language) => {
  if (language !== "Tamil") return style;
  const flattenedStyle = StyleSheet.flatten(style) || {};
  const fontSize = typeof flattenedStyle.fontSize === "number"
    ? flattenedStyle.fontSize
    : 14;

  return {
    ...flattenedStyle,
    fontSize: Math.max(9, Math.round(fontSize * 0.9)),
    ...(typeof flattenedStyle.lineHeight === "number"
      ? { lineHeight: Math.max(10, Math.round(flattenedStyle.lineHeight * 0.9)) }
      : {}),
  };
};

export const LocalizedText = ({ children, style, ...props }) => {
  const { language } = useTheme();
  return (
    <NativeText {...props} style={scaleTamilTextStyle(style, language)}>
      {translateChildren(children)}
    </NativeText>
  );
};

export const LocalizedTextInput = ({ placeholder, accessibilityLabel, style, ...props }) => {
  const { language } = useTheme();
  return (
    <NativeTextInput
      {...props}
      style={scaleTamilTextStyle(style, language)}
      placeholder={translate(placeholder)}
      accessibilityLabel={translate(accessibilityLabel)}
    />
  );
};

export const LocalizedAlert = {
  alert(title, message, buttons, options) {
    const translatedButtons = Array.isArray(buttons)
      ? buttons.map((button) => ({ ...button, text: translate(button.text) }))
      : buttons;
    NativeAlert.alert(translate(title), translate(message), translatedButtons, options);
  },
};
