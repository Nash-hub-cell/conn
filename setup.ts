import 'react-native-gesture-handler/jestSetup';
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// Mock React Native modules
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    Alert: {
      alert: jest.fn(),
    },
    Dimensions: {
      get: jest.fn(() => ({ width: 375, height: 667 })),
    },
  };
});

// Mock React Navigation
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    canGoBack: jest.fn(() => true),
  }),
  useFocusEffect: jest.fn(),
  useRoute: () => ({
    params: {},
  }),
}));

// Mock Firebase
jest.mock('@react-native-firebase/auth', () => ({
  __esModule: true,
  default: () => ({
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signOut: jest.fn(),
    onAuthStateChanged: jest.fn(),
    currentUser: null,
  }),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  __esModule: true,
  default: () => ({
    collection: jest.fn(() => ({
      doc: jest.fn(() => ({
        set: jest.fn(),
        get: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      })),
      add: jest.fn(),
      where: jest.fn(() => ({
        get: jest.fn(),
        orderBy: jest.fn(() => ({
          get: jest.fn(),
          limit: jest.fn(() => ({
            get: jest.fn(),
          })),
        })),
      })),
      orderBy: jest.fn(() => ({
        get: jest.fn(),
        limit: jest.fn(() => ({
          get: jest.fn(),
        })),
      })),
    })),
  }),
}));

jest.mock('@react-native-firebase/storage', () => ({
  __esModule: true,
  default: () => ({
    ref: jest.fn(() => ({
      putFile: jest.fn(),
      getDownloadURL: jest.fn(),
    })),
  }),
}));

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({
    isConnected: true,
    type: 'wifi',
  })),
  addEventListener: jest.fn(),
}));

// Mock Vector Icons
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// Mock React Native Paper
jest.mock('react-native-paper', () => ({
  Provider: ({ children }: any) => children,
  Text: ({ children, ...props }: any) => children,
  Button: ({ children, onPress, ...props }: any) => children,
  Card: ({ children, ...props }: any) => children,
  Surface: ({ children, ...props }: any) => children,
  Chip: ({ children, ...props }: any) => children,
  Avatar: {
    Image: ({ ...props }: any) => null,
    Icon: ({ ...props }: any) => null,
  },
  List: {
    Item: ({ title, ...props }: any) => title,
    Icon: ({ ...props }: any) => null,
  },
  Switch: ({ ...props }: any) => null,
  RadioButton: {
    Group: ({ children, ...props }: any) => children,
    Item: ({ ...props }: any) => null,
  },
  ProgressBar: ({ ...props }: any) => null,
  Snackbar: ({ children, ...props }: any) => children,
  Banner: ({ children, ...props }: any) => children,
  FAB: ({ ...props }: any) => null,
  SearchBar: ({ ...props }: any) => null,
  Modal: ({ children, ...props }: any) => children,
  Portal: ({ children, ...props }: any) => children,
  Divider: ({ ...props }: any) => null,
  IconButton: ({ ...props }: any) => null,
  Menu: {
    Item: ({ title, ...props }: any) => title,
  },
  Checkbox: ({ ...props }: any) => null,
}));

// Mock Redux Persist
jest.mock('redux-persist/integration/react', () => ({
  PersistGate: ({ children }: any) => children,
}));

// Mock React Native Gesture Handler
jest.mock('react-native-gesture-handler', () => ({
  State: {},
  PanGestureHandler: 'View',
  TapGestureHandler: 'View',
  FlatList: 'FlatList',
  ScrollView: 'ScrollView',
  Directions: {},
}));

// Mock React Native Image Picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));

// Mock React Native Maps
jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
  Circle: 'Circle',
}));

// Mock Push Notifications
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({
    requestPermission: jest.fn(),
    getToken: jest.fn(),
    onMessage: jest.fn(),
    onNotificationOpenedApp: jest.fn(),
    getInitialNotification: jest.fn(),
  }),
}));

// Global test utilities
global.console = {
  ...console,
  // Suppress console.log in tests
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Increase timeout for async operations
jest.setTimeout(10000);