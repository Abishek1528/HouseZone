import { StyleSheet, Platform } from 'react-native';
import { responsiveFontSize } from '../shared/utils/responsive';
import typography from './typography';

const signupStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f0f0',
  },
  headerSection: {
    backgroundColor: '#1e3a5f',
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 30,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    zIndex: 1,
  },
  headerTitle: {
    fontSize: responsiveFontSize(22),
    fontFamily: typography.fonts.bold,
    color: '#fff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: responsiveFontSize(14),
    fontFamily: typography.fonts.primary,
    color: '#e2e8f0',
    marginTop: 4,
    lineHeight: 20,
    textAlign: 'center',
  },
  contentSection: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 12,
    marginBottom: 20,
    zIndex: 2,
    elevation: 10,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 25,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 15,
    elevation: 12,
  },
  formCardTitle: {
    fontSize: responsiveFontSize(20),
    fontFamily: typography.fonts.bold,
    color: '#000',
    marginBottom: 5,
    textAlign: 'left',
  },
  formCardSubtitle: {
    fontSize: responsiveFontSize(11),
    fontFamily: typography.fonts.primary,
    color: '#666',
    marginBottom: 20,
    textAlign: 'left',
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: responsiveFontSize(12),
    fontFamily: typography.fonts.bold,
    color: '#000',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  input: {
    backgroundColor: '#f8f8f8',
    borderWidth: 0,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: responsiveFontSize(14),
    fontFamily: typography.fonts.primary,
    color: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: responsiveFontSize(14),
    fontFamily: typography.fonts.primary,
    color: '#000',
  },
  eyeIcon: {
    paddingHorizontal: 15,
  },
  signupButton: {
    backgroundColor: '#1e3a5f',
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginBottom: 15,
  },
  signupButtonText: {
    color: '#fff',
    fontSize: responsiveFontSize(14),
    fontFamily: typography.fonts.bold,
  },
  loginLinkContainer: {
    alignItems: 'center',
  },
  loginLinkText: {
    color: '#000',
    fontSize: responsiveFontSize(12),
    fontFamily: typography.fonts.bold,
  },
});

export default signupStyles;
