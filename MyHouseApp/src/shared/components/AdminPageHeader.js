import React from "react";
import { View } from "react-native";
import adminStyles from "../../styles/admin/adminStyles";
import PageBackButton from "./PageBackButton";
import { LocalizedText as Text } from '../../localization/components.js';

const AdminPageHeader = ({ title, subtitle }) => (
  <View style={adminStyles.pageHeader}>
    <View style={adminStyles.pageHeaderTitleRow}>
      <PageBackButton />
      <Text numberOfLines={2} style={adminStyles.pageHeaderTitle}>{title}</Text>
    </View>
    {subtitle ? <Text style={adminStyles.pageHeaderSubtitle}>{subtitle}</Text> : null}
  </View>
);

export default AdminPageHeader;
