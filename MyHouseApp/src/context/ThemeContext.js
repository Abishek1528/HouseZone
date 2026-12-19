import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setActiveLanguage } from '../localization/translations';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [language, setLanguageState] = useState('English');
  const ignoreSavedLanguageRef = useRef(false);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const [savedTheme, savedLanguage] = await Promise.all([
          AsyncStorage.getItem('appTheme'),
          AsyncStorage.getItem('appLanguage'),
        ]);
        if (savedTheme !== null) setIsDarkMode(savedTheme === 'dark');
        if (savedLanguage !== null && !ignoreSavedLanguageRef.current) {
          const language = savedLanguage === 'Tamil' ? 'Tamil' : 'English';
          setActiveLanguage(language);
          setLanguageState(language);
        }
      } catch (error) {
        console.error('Error loading app preferences:', error);
      }
    };
    loadPreferences();
  }, []);

  const toggleTheme = async () => {
    try {
      const newMode = !isDarkMode;
      setIsDarkMode(newMode);
      await AsyncStorage.setItem('appTheme', newMode ? 'dark' : 'light');
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const changeLanguage = async (newLanguage) => {
    const selectedLanguage = newLanguage === 'Tamil' ? 'Tamil' : 'English';
    ignoreSavedLanguageRef.current = true;
    try {
      await AsyncStorage.setItem('appLanguage', selectedLanguage);
    } catch (error) {
      console.error('Error saving app language:', error);
      throw error;
    }
    setActiveLanguage(selectedLanguage);
    setLanguageState(selectedLanguage);
  };

  const resetLanguageToEnglish = useCallback(() => {
    ignoreSavedLanguageRef.current = true;
    setActiveLanguage('English');
    setLanguageState('English');
  }, []);

  const theme = {
    dark: isDarkMode,
    language,
    changeLanguage,
    resetLanguageToEnglish,
    colors: {
      background: isDarkMode ? '#121212' : '#ffffff',
      text: isDarkMode ? '#ffffff' : '#333333',
      subText: isDarkMode ? '#aaaaaa' : '#666666',
      card: isDarkMode ? '#1e1e1e' : '#f9f9f9',
      border: isDarkMode ? '#333333' : '#cccccc',
      primary: '#4A90E2',
      secondary: '#FF6B6B',
      placeholder: isDarkMode ? '#555555' : '#999999',
    },
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
