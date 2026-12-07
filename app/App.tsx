import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { TabBar } from './src/components/TabBar';
import { colors } from './src/theme';
import type { RootStackParamList, TabParamList } from './src/navigation';

import Login from './src/screens/Login';
import Consent from './src/screens/Consent';
import LocationScreen from './src/screens/Location';
import Notifications from './src/screens/Notifications';
import Interests from './src/screens/Interests';
import Discover from './src/screens/Discover';
import Likes from './src/screens/Likes';
import Messages from './src/screens/Messages';
import Chat from './src/screens/Chat';
import Profile from './src/screens/Profile';
import Me from './src/screens/Me';
import Settings from './src/screens/Settings';
import EditProfile from './src/screens/EditProfile';
import Match from './src/screens/Match';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.page, card: colors.page, border: colors.line },
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tab.Screen name="Discover" component={Discover} options={{ title: '发现' }} />
      <Tab.Screen name="Likes" component={Likes} options={{ title: '喜欢' }} />
      <Tab.Screen name="Messages" component={Messages} options={{ title: '消息' }} />
      <Tab.Screen name="Me" component={Me} options={{ title: '我的' }} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="Consent" component={Consent} />
          <Stack.Screen name="Location" component={LocationScreen} />
          <Stack.Screen name="Notifications" component={Notifications} />
          <Stack.Screen name="Interests" component={Interests} />
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="Chat" component={Chat} />
          <Stack.Screen name="Profile" component={Profile} />
          <Stack.Screen name="Settings" component={Settings} />
          <Stack.Screen name="EditProfile" component={EditProfile} />
          <Stack.Screen
            name="Match"
            component={Match}
            options={{ presentation: 'transparentModal', animation: 'fade' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
