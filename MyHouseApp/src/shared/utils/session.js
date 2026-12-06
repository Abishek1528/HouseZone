import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_STARTED_AT_KEY = 'sessionStartedAt';
const SESSION_DURATION_MS = 2 * 24 * 60 * 60 * 1000;

export async function saveUserSession(userDetails) {
  await AsyncStorage.multiSet([
    ['userDetails', JSON.stringify(userDetails)],
    [SESSION_STARTED_AT_KEY, String(Date.now())],
  ]);
}

export async function getValidUserSession() {
  const values = await AsyncStorage.multiGet(['userDetails', SESSION_STARTED_AT_KEY]);
  const userDetailsValue = values[0][1];
  const sessionStartedAtValue = values[1][1];
  const sessionStartedAt = Number(sessionStartedAtValue);
  const isValidSession = userDetailsValue
    && Number.isFinite(sessionStartedAt)
    && sessionStartedAt <= Date.now()
    && Date.now() - sessionStartedAt < SESSION_DURATION_MS;

  if (!isValidSession) {
    await clearUserSession();
    return null;
  }

  try {
    return JSON.parse(userDetailsValue);
  } catch (error) {
    console.warn('Invalid stored user session:', error);
    await clearUserSession();
    return null;
  }
}

export async function clearUserSession() {
  await AsyncStorage.multiRemove(['userDetails', SESSION_STARTED_AT_KEY]);
}
