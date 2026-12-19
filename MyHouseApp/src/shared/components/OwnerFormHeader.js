import React from "react";
import { View } from "react-native";
import { getOwnerFormStyles } from "../../styles/ownerFormStyles";
import PageBackButton from "./PageBackButton";
import { LocalizedText as Text } from '../../localization/components.js';

const OwnerFormHeader = ({ title, step, maxSteps, dark, onBack }) => {
  const ofs = getOwnerFormStyles({}, dark);

  return (
    <View style={[ofs.headerSection, { flexGrow: 0, flexShrink: 0, alignSelf: "stretch" }]}>
      <View style={[ofs.headerTitleRow, { flexDirection: "row", alignItems: "center", width: "100%" }]}>
        <PageBackButton onPress={onBack} />
        <Text style={[ofs.headerTitle, { flex: 1, flexShrink: 1 }]}>{title}</Text>
        <View style={[ofs.headerTitleSpacer, { width: 42, height: 42 }]} />
      </View>
      <Text style={ofs.headerSubtitle}>
        Fill in the details below to list your property
      </Text>

      <View style={ofs.stepProgressRow}>
        {Array.from({ length: maxSteps }, (_, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === step;
          const isCompleted = stepNumber < step;

          return (
            <React.Fragment key={stepNumber}>
              <View style={[ofs.stepNode, { minWidth: 32 }]}>
                <View
                  style={[
                    ofs.stepCircle,
                    isCompleted && ofs.stepCircleDone,
                    isActive && ofs.stepCircleActive,
                  ]}
                >
                  <Text
                    style={[
                      ofs.stepCircleText,
                      (isActive || isCompleted) && ofs.stepCircleTextActive,
                    ]}
                  >
                    {stepNumber}
                  </Text>
                </View>
              </View>

              {stepNumber < maxSteps ? (
                <View
                  style={[
                    ofs.stepConnector,
                    isCompleted && ofs.stepConnectorDone,
                  ]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

export default OwnerFormHeader;
