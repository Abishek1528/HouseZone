import React from "react";
import { View } from "react-native";
import { tenantListStyles } from "../../styles/tenantPageStyles";
import PageBackButton from "./PageBackButton";
import { LocalizedText as Text } from '../../localization/components.js';

const TenantPageHeader = ({ title, subtitle }) => (
  <View style={tenantListStyles.pageHeader}>
    <View style={tenantListStyles.pageHeaderTitleRow}>
      <PageBackButton />
      <Text style={tenantListStyles.pageHeaderTitle}>{title}</Text>
      <View style={tenantListStyles.pageHeaderBackSpacer} />
    </View>
    {subtitle ? (
      <Text style={tenantListStyles.pageHeaderSubtitle}>{subtitle}</Text>
    ) : null}
  </View>
);

export default TenantPageHeader;
