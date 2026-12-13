import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../components/Header';

import Login from '../screens/login';
import Signup from '../screens/signup';
import Dummy from '../screens/dummy';
import Home from '../screens/home';
import JobSeeker from '../screens/jobSeeker';
import JobGiver from '../screens/jobGiver';
import AddJobGiver from '../screens/jobGiver/index';
import AddHouse from '../screens/residential/index';
import AddBusiness from '../screens/business/index';
import AddMachinery from '../screens/machinery/index';
import AddVehicles from '../screens/vehicles/index';
import PropertiesList from '../screens/residential/tenant';
import PropertyDetails from '../screens/residential/tenant/PropertyDetails';
import TenantDetails from '../screens/residential/tenant/TenantDetails';
import NewTenantForm from '../screens/residential/tenant/NewTenantForm';
import BusinessPropertiesList from '../screens/business/tenant/PropertiesList';
import BusinessPropertyDetails from '../screens/business/tenant/PropertyDetails';
import VehiclesList from '../screens/vehicles/tenant/VehiclesList';
import VehicleDetails from '../screens/vehicles/tenant/VehicleDetails';
import MachineryListPage from '../screens/machinery/tenant/MachineryListPage';
import MachineryDetailsPage from '../screens/machinery/tenant/MachineryDetailsPage';
import JobDetails from '../screens/jobSeeker/JobDetails';
import JobSeekerForm from '../screens/jobSeeker/JobSeekerForm';
import JobSeekerMyApplications from '../screens/jobSeeker/JobSeekerMyApplications';
import JobSeekerProfileForm from '../screens/jobSeeker/JobSeekerProfileForm';
import JobGiverJobSeekers from '../screens/jobGiver/JobGiverJobSeekers';
import JobGiverJobSeekerDetails from '../screens/jobGiver/JobGiverJobSeekerDetails';
import JobSeekerProfileDetails from '../screens/jobGiver/JobSeekerProfileDetails';
import Profile from '../screens/Profile';
import MyHistory from '../screens/MyHistory';
import Settings from '../screens/Settings';
// Import all admin components
import {
  AdminDashboard,
  SignupPage,
  LoginPage,
  ResidentialOwnerPage,
  ResidentialTenantPage,
  BusinessOwnerPage,
  BusinessTenantPage,
  VehiclesOwnerPage,
  VehiclesTenantPage,
  MachineryOwnerPage,
  MachineryTenantPage,
  ConditionsPage,
  JobGiverAdminPage,
  JobSeekerAdminPage
} from '../screens/admin';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={({ navigation, route }) => ({
          headerShown: true,
          header: () => <Header navigation={navigation} route={route} />,
          contentStyle: { paddingBottom: insets.bottom },
        })}
      >
        <Stack.Screen name="Dummy" component={Dummy} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Signup" component={Signup} />
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen name="AddHouse" component={AddHouse} />
      <Stack.Screen name="AddBusiness" component={AddBusiness} />
      <Stack.Screen name="AddVehicles" component={AddVehicles} />
      <Stack.Screen name="AddMachinery" component={AddMachinery} />
      <Stack.Screen name="JobSeeker" component={JobSeeker} />
        <Stack.Screen name="JobDetails" component={JobDetails} />
        <Stack.Screen name="JobSeekerForm" component={JobSeekerForm} />
        <Stack.Screen name="JobSeekerMyApplications" component={JobSeekerMyApplications} />
        <Stack.Screen name="JobSeekerProfileForm" component={JobSeekerProfileForm} />
        <Stack.Screen name="JobGiver" component={JobGiver} />
        <Stack.Screen name="AddJobGiver" component={AddJobGiver} />
        <Stack.Screen name="JobGiverJobSeekers" component={JobGiverJobSeekers} />
        <Stack.Screen name="JobGiverJobSeekerDetails" component={JobGiverJobSeekerDetails} />
        <Stack.Screen name="JobSeekerProfileDetails" component={JobSeekerProfileDetails} />
        <Stack.Screen name="BusinessPropertiesList" component={BusinessPropertiesList} />
        <Stack.Screen name="PropertiesList" component={PropertiesList} />
        <Stack.Screen name="PropertyDetails" component={PropertyDetails} />
        <Stack.Screen name="TenantDetails" component={TenantDetails} />
        <Stack.Screen name="NewTenantForm" component={NewTenantForm} />
        <Stack.Screen name="BusinessPropertyDetails" component={BusinessPropertyDetails} />
        <Stack.Screen name="VehiclesList" component={VehiclesList} />
        <Stack.Screen name="VehicleDetails" component={VehicleDetails} />
        <Stack.Screen name="MachineryListPage" component={MachineryListPage} />
        <Stack.Screen name="MachineryDetailsPage" component={MachineryDetailsPage} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="MyHistory" component={MyHistory} />
        <Stack.Screen name="Settings" component={Settings} />
        {/* Admin screens */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        <Stack.Screen name="SignupPage" component={SignupPage} />
        <Stack.Screen name="LoginPage" component={LoginPage} />
        <Stack.Screen name="ResidentialOwnerPage" component={ResidentialOwnerPage} />
        <Stack.Screen name="ResidentialTenantPage" component={ResidentialTenantPage} />
        <Stack.Screen name="BusinessOwnerPage" component={BusinessOwnerPage} />
        <Stack.Screen name="BusinessTenantPage" component={BusinessTenantPage} />
        <Stack.Screen name="VehiclesOwnerPage" component={VehiclesOwnerPage} />
        <Stack.Screen name="VehiclesTenantPage" component={VehiclesTenantPage} />
        <Stack.Screen name="MachineryOwnerPage" component={MachineryOwnerPage} />
        <Stack.Screen name="MachineryTenantPage" component={MachineryTenantPage} />
        <Stack.Screen name="ConditionsPage" component={ConditionsPage} />
        <Stack.Screen name="JobGiverAdminPage" component={JobGiverAdminPage} />
        <Stack.Screen name="JobSeekerAdminPage" component={JobSeekerAdminPage} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
