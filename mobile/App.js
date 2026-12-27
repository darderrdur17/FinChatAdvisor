import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';

import { AuthProvider, useAuth } from './src/lib/auth';
import ErrorBoundary from './src/components/ErrorBoundary';
import HomeScreen from './src/screens/HomeScreen';
import ChatScreen from './src/screens/ChatScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import GamesScreen from './src/screens/GamesScreen';
import NewsScreen from './src/screens/NewsScreen';
import BudgetBlitzScreen from './src/screens/BudgetBlitzScreen';
import QuizQuestScreen from './src/screens/QuizQuestScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#2563EB',
    background: '#F8FAFC',
    card: '#FFFFFF',
    text: '#0F172A',
    border: '#E2E8F0',
  },
};

const headerOptions = {
  headerStyle: { backgroundColor: '#2563EB' },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontWeight: '700' },
};

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'FinChatAdvisor' }} />
      <Stack.Screen
        name="Privacy"
        component={PrivacyScreen}
        options={{ title: 'Privacy policy' }}
      />
    </Stack.Navigator>
  );
}

function GamesStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen
        name="GamesList"
        component={GamesScreen}
        options={{ title: 'Learning Games' }}
      />
      <Stack.Screen
        name="BudgetBlitz"
        component={BudgetBlitzScreen}
        options={{ title: 'Budget Blitz' }}
      />
      <Stack.Screen
        name="QuizQuest"
        component={QuizQuestScreen}
        options={{ title: 'Quiz Quest' }}
      />
    </Stack.Navigator>
  );
}

const TAB_ICONS = {
  Home: ['home', 'home-outline'],
  Chat: ['chatbubbles', 'chatbubbles-outline'],
  Dashboard: ['bar-chart', 'bar-chart-outline'],
  Games: ['game-controller', 'game-controller-outline'],
  News: ['newspaper', 'newspaper-outline'],
};

function HeaderAccountButton({ navigation }) {
  const { user, openAuth } = useAuth();
  const initials = user
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : null;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={
        user ? `${initials}. Account for ${user.name}` : 'Sign in or create an account'
      }
      testID="header-account"
      onPress={() => (user ? navigation.navigate('Home') : openAuth())}
      style={user ? styles.accountAvatar : styles.accountButton}
    >
      <Text style={user ? styles.accountAvatarText : styles.accountButtonText}>
        {user ? initials : 'Sign in'}
      </Text>
    </TouchableOpacity>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const [active, inactive] = TAB_ICONS[route.name] || ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#64748B',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', paddingBottom: 2 },
        headerRight: () => <HeaderAccountButton navigation={navigation} />,
        ...headerOptions,
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{ headerShown: false, tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{ title: 'FinBot Chat', tabBarLabel: 'Chat' }}
      />
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen
        name="Games"
        component={GamesStack}
        options={{ headerShown: false, tabBarLabel: 'Games' }}
      />
      <Tab.Screen
        name="News"
        component={NewsScreen}
        options={{ title: 'Financial News', tabBarLabel: 'News' }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1 },
  accountButton: {
    marginRight: 12,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  accountButtonText: { color: '#1D4ED8', fontSize: 13, fontWeight: '700' },
  accountAvatar: {
    marginRight: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  accountAvatarText: { color: '#1D4ED8', fontSize: 12, fontWeight: '800' },
});

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SafeAreaProvider>
          <NavigationContainer
            theme={navigationTheme}
            linking={{
              prefixes: [],
              config: {
                screens: {
                  Home: {
                    path: 'Home',
                    screens: {
                      Home: '',
                      Privacy: 'Privacy',
                    },
                  },
                  Chat: 'Chat',
                  Dashboard: 'Dashboard',
                  Games: {
                    path: 'Games',
                    screens: {
                      GamesList: '',
                      BudgetBlitz: 'BudgetBlitz',
                      QuizQuest: 'QuizQuest',
                    },
                  },
                  News: 'News',
                },
              },
            }}
          >
            <StatusBar style="light" backgroundColor="#2563EB" />
            <View style={styles.appRoot} role="main">
              <MainTabs />
            </View>
          </NavigationContainer>
        </SafeAreaProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
