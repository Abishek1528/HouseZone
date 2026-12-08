import { StyleSheet } from "react-native";

const headerStyles = StyleSheet.create({
  safeArea: {
    borderBottomWidth: 1,
    zIndex: 2,
  },
  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  leading: {
    flexDirection: "row",
    alignItems: "center",
    zIndex: 1,
  },
  iconButton: {
    width: 38,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    position: "absolute",
    left: 88,
    right: 50,
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 19,
    fontWeight: "bold",
    marginLeft: 8,
  },
  menuOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  menuBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  menuPanel: {
    flex: 1,
    width: "78%",
    maxWidth: 320,
    paddingHorizontal: 20,
    paddingTop: 16,
    elevation: 10,
  },
  menuHeading: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 21,
    fontWeight: "700",
  },
  closeButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItem: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuItemLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 14,
  },
});

export default headerStyles;
