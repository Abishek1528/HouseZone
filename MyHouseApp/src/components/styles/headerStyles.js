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
  authHeader: {
    justifyContent: "center",
  },
  iconButton: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  headerCenter: {
    position: "absolute",
    left: 54,
    right: 54,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    flexShrink: 1,
  },
  authTitle: {
    fontSize: 19,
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
