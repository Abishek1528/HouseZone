import React from "react";
import { View } from "react-native";
import OptionButtonGroup from "./OptionButtonGroup";
import SearchableDropdown from "./SearchableDropdown";
import { tenantListStyles } from "../../styles/tenantPageStyles";
import { LocalizedText as Text } from '../../localization/components.js';

/**
 * Full-width filter card for tenant listing screens.
 * Each section: label + wrapping option chips (no outlined form shell) OR searchable dropdown.
 */
const TenantFilterPanel = ({ title = null, sections = [], colors }) => {
  if (!sections.length) return null;

  return (
    <View style={tenantListStyles.filterPanel}>
      {title ? <Text style={tenantListStyles.filterPanelTitle}>{title}</Text> : null}
      {sections.map((section, index) => (
        <View key={section.key || section.label || index}>
          {index > 0 ? <View style={tenantListStyles.filterDivider} /> : null}
          <View style={tenantListStyles.filterSection}>
            {section.type === 'searchable' ? (
              <SearchableDropdown
                label={String(section.label || "").replace(/:$/, "")}
                options={section.options}
                selectedValue={section.value}
                onSelect={section.onSelect}
                placeholder={section.placeholder || "Search..."}
              />
            ) : (
              <>
                <Text style={tenantListStyles.filterSectionLabel}>
                  {String(section.label || "").replace(/:$/, "")}
                </Text>
                <OptionButtonGroup
                  options={section.options}
                  selectedValue={section.value}
                  onSelect={section.onSelect}
                  colors={colors}
                  layout="filter"
                />
              </>
            )}
          </View>
        </View>
      ))}
    </View>
  );
};

export default TenantFilterPanel;
