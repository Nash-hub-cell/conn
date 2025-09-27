import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {Provider as PaperProvider} from 'react-native-paper';
import {Provider as ReduxProvider} from 'react-redux';
import {store} from '@store/index';
import {MainNavigator} from '@components/navigation/MainNavigator';
import {AuthProvider} from '@services/auth/AuthContext';
import {theme} from '@utils/theme';

const App: React.FC = () => {
  return (
    <ReduxProvider store={store}>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <NavigationContainer>
            <MainNavigator />
          </NavigationContainer>
        </AuthProvider>
      </PaperProvider>
    </ReduxProvider>
  );
};

export default App;