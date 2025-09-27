import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useSelector} from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {RootState} from '@store/index';
import {theme} from '@utils/theme';

// Auth Screens
import SignInScreen from '@screens/auth/SignInScreen';
import SignUpScreen from '@screens/auth/SignUpScreen';
import ForgotPasswordScreen from '@screens/auth/ForgotPasswordScreen';
import PhoneVerificationScreen from '@screens/auth/PhoneVerificationScreen';

// Main Tab Screens
import HomeScreen from '@screens/home/HomeScreen';
import OpportunitiesScreen from '@screens/opportunities/OpportunitiesScreen';
import ResourcesScreen from '@screens/resources/ResourcesScreen';
import EventsScreen from '@screens/events/EventsScreen';
import ProfileScreen from '@screens/profile/ProfileScreen';

// Opportunity Screens
import OpportunityDetailsScreen from '@screens/opportunities/OpportunityDetailsScreen';
import CreateOpportunityScreen from '@screens/opportunities/CreateOpportunityScreen';
import OpportunityMapScreen from '@screens/opportunities/OpportunityMapScreen';

// Profile Screens  
import EditProfileScreen from '@screens/profile/EditProfileScreen';

// Resource Screens
import ResourceDetailsScreen from '@screens/resources/ResourceDetailsScreen';
import CreateResourceScreen from '@screens/resources/CreateResourceScreen';

// Event Screens
import EventDetailsScreen from '@screens/events/EventDetailsScreen';
import CreateEventScreen from '@screens/events/CreateEventScreen';

// Chat Screens
import ChatScreen from '@screens/chat/ChatScreen';
import ChatListScreen from '@screens/chat/ChatListScreen';

// Detail Screens (Placeholders for now)
import {
  NotificationsScreen,
} from '@screens/placeholder/DetailScreens';

// Loading Screen
import LoadingScreen from '@screens/common/LoadingScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="PhoneVerification" component={PhoneVerificationScreen} />
    </Stack.Navigator>
  );
};

const OpportunityStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="OpportunityList"
        component={OpportunitiesScreen}
        options={{title: 'Opportunities'}}
      />
      <Stack.Screen
        name="OpportunityDetails"
        component={OpportunityDetailsScreen}
        options={{title: 'Opportunity Details'}}
      />
      <Stack.Screen
        name="CreateOpportunity"
        component={CreateOpportunityScreen}
        options={{title: 'Create Opportunity'}}
      />
      <Stack.Screen
        name="OpportunityMap"
        component={OpportunityMapScreen}
        options={{title: 'Map View'}}
      />
    </Stack.Navigator>
  );
};

const ResourceStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="ResourceList"
        component={ResourcesScreen}
        options={{title: 'Resources'}}
      />
      <Stack.Screen
        name="ResourceDetails"
        component={ResourceDetailsScreen}
        options={{title: 'Resource Details'}}
      />
      <Stack.Screen
        name="CreateResource"
        component={CreateResourceScreen}
        options={{title: 'Share Resource'}}
      />
    </Stack.Navigator>
  );
};

const EventStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="EventList"
        component={EventsScreen}
        options={{title: 'Events'}}
      />
      <Stack.Screen
        name="EventDetails"
        component={EventDetailsScreen}
        options={{title: 'Event Details'}}
      />
      <Stack.Screen
        name="CreateEvent"
        component={CreateEventScreen}
        options={{title: 'Create Event'}}
      />
    </Stack.Navigator>
  );
};

const ProfileStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="ProfileMain"
        component={ProfileScreen}
        options={{title: 'Profile'}}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{title: 'Edit Profile'}}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{title: 'Notifications'}}
      />
      <Stack.Screen
        name="ChatList"
        component={ChatListScreen}
        options={{title: 'Messages'}}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({route}: any) => ({
          title: route.params?.chatName || 'Chat',
        })}
      />
    </Stack.Navigator>
  );
};

const MainTabs = () => {
  const {unreadCount} = useSelector((state: RootState) => state.notifications);

  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarIcon: ({focused, color, size}) => {
          let iconName: string;

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Opportunities':
              iconName = focused ? 'hand-heart' : 'hand-heart-outline';
              break;
            case 'Resources':
              iconName = focused ? 'share' : 'share-outline';
              break;
            case 'Events':
              iconName = focused ? 'calendar' : 'calendar-outline';
              break;
            case 'Profile':
              iconName = focused ? 'account' : 'account-outline';
              break;
            default:
              iconName = 'help-circle-outline';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        tabBarBadge: route.name === 'Profile' && unreadCount > 0 ? unreadCount : undefined,
      })}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="Opportunities"
        component={OpportunityStack}
        options={{
          tabBarLabel: 'Volunteer',
        }}
      />
      <Tab.Screen
        name="Resources"
        component={ResourceStack}
        options={{
          tabBarLabel: 'Share',
        }}
      />
      <Tab.Screen
        name="Events"
        component={EventStack}
        options={{
          tabBarLabel: 'Events',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};

export const MainNavigator = () => {
  const {isAuthenticated, isInitialized} = useSelector((state: RootState) => state.auth);

  if (!isInitialized) {
    return <LoadingScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {isAuthenticated ? (
        <Stack.Screen name="MainTabs" component={MainTabs} />
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
};