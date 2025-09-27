import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import OfflineIndicator from '@components/offline/OfflineIndicator';
import { renderWithProviders } from '../../utils/testUtils';
import { RootState } from '@store/index';

describe('OfflineIndicator', () => {
  const createMockOfflineState = (overrides = {}) => ({
    offline: {
      isOnline: false,
      networkStatus: {
        connectionType: 'none',
        isWiFi: false,
        strength: 'none',
      },
      syncStatus: 'pending',
      syncInProgress: false,
      pendingActionsCount: 3,
      lastSyncTime: new Date('2024-01-25T10:00:00Z'),
      offlineSettings: {
        enableOfflineMode: true,
        autoSync: true,
        syncInterval: 30,
        maxCacheSize: 100,
        syncOnWiFiOnly: false,
        enableBackgroundSync: true,
        cacheRetentionDays: 7,
      },
      offlineMetrics: null,
      cacheSize: 0,
      loading: false,
      error: null,
      ...overrides,
    },
  });

  describe('Banner Variant', () => {
    it('should show offline banner when offline', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="banner" />,
        { preloadedState: state }
      );

      expect(screen.getByText('You are currently offline')).toBeTruthy();
      expect(screen.getByText('Some features may be limited')).toBeTruthy();
    });

    it('should not show banner when online', () => {
      const state = createMockOfflineState({
        isOnline: true,
        networkStatus: {
          connectionType: 'wifi',
          isWiFi: true,
          strength: 'strong',
        },
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" />,
        { preloadedState: state }
      );

      expect(screen.queryByText('You are currently offline')).toBeFalsy();
    });

    it('should show sync progress when syncing', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: true,
        syncStatus: 'syncing',
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showSyncProgress />,
        { preloadedState: state }
      );

      expect(screen.getByText('Syncing...')).toBeTruthy();
    });

    it('should be dismissible when specified', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="banner" dismissible />,
        { preloadedState: state }
      );

      const dismissButton = screen.getByLabelText('Dismiss');
      fireEvent.press(dismissButton);

      expect(screen.queryByText('You are currently offline')).toBeFalsy();
    });
  });

  describe('Snackbar Variant', () => {
    it('should show offline snackbar when offline', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="snackbar" />,
        { preloadedState: state }
      );

      expect(screen.getByText('Offline')).toBeTruthy();
    });

    it('should show pending actions count', () => {
      const state = createMockOfflineState({
        pendingActionsCount: 5,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="snackbar" showPendingActions />,
        { preloadedState: state }
      );

      expect(screen.getByText('5 pending actions')).toBeTruthy();
    });

    it('should hide after specified duration', async () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="snackbar" duration={1000} />,
        { preloadedState: state }
      );

      expect(screen.getByText('Offline')).toBeTruthy();

      // Wait for auto-hide
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      expect(screen.queryByText('Offline')).toBeFalsy();
    });
  });

  describe('Chip Variant', () => {
    it('should show offline chip when offline', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="chip" />,
        { preloadedState: state }
      );

      expect(screen.getByText('Offline')).toBeTruthy();
    });

    it('should show online chip when online', () => {
      const state = createMockOfflineState({
        isOnline: true,
        networkStatus: {
          connectionType: 'wifi',
          isWiFi: true,
          strength: 'strong',
        },
      });
      
      renderWithProviders(
        <OfflineIndicator variant="chip" showWhenOnline />,
        { preloadedState: state }
      );

      expect(screen.getByText('Online')).toBeTruthy();
    });

    it('should not show chip when online and showWhenOnline is false', () => {
      const state = createMockOfflineState({
        isOnline: true,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="chip" showWhenOnline={false} />,
        { preloadedState: state }
      );

      expect(screen.queryByText('Online')).toBeFalsy();
      expect(screen.queryByText('Offline')).toBeFalsy();
    });
  });

  describe('Inline Variant', () => {
    it('should show inline offline status', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="inline" />,
        { preloadedState: state }
      );

      expect(screen.getByText('Offline')).toBeTruthy();
    });

    it('should show custom offline message', () => {
      const state = createMockOfflineState();
      const customMessage = 'No internet connection';
      
      renderWithProviders(
        <OfflineIndicator variant="inline" offlineMessage={customMessage} />,
        { preloadedState: state }
      );

      expect(screen.getByText(customMessage)).toBeTruthy();
    });

    it('should show sync status when syncing', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: true,
        syncStatus: 'syncing',
      });
      
      renderWithProviders(
        <OfflineIndicator variant="inline" showSyncProgress />,
        { preloadedState: state }
      );

      expect(screen.getByText('Syncing...')).toBeTruthy();
    });
  });

  describe('Sync Progress', () => {
    it('should show sync progress when enabled', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: true,
        syncStatus: 'syncing',
        pendingActionsCount: 3,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showSyncProgress />,
        { preloadedState: state }
      );

      expect(screen.getByText('Syncing...')).toBeTruthy();
      expect(screen.getByText('3 actions remaining')).toBeTruthy();
    });

    it('should show sync completed status', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: false,
        syncStatus: 'synced',
        pendingActionsCount: 0,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showSyncProgress />,
        { preloadedState: state }
      );

      expect(screen.getByText('Sync completed')).toBeTruthy();
    });

    it('should show sync failed status', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: false,
        syncStatus: 'sync_failed',
        pendingActionsCount: 2,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showSyncProgress />,
        { preloadedState: state }
      );

      expect(screen.getByText('Sync failed')).toBeTruthy();
      expect(screen.getByText('2 actions pending')).toBeTruthy();
    });
  });

  describe('Pending Actions', () => {
    it('should show pending actions count when enabled', () => {
      const state = createMockOfflineState({
        pendingActionsCount: 7,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showPendingActions />,
        { preloadedState: state }
      );

      expect(screen.getByText('7 pending actions')).toBeTruthy();
    });

    it('should not show pending actions when count is zero', () => {
      const state = createMockOfflineState({
        pendingActionsCount: 0,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showPendingActions />,
        { preloadedState: state }
      );

      expect(screen.queryByText('0 pending actions')).toBeFalsy();
    });

    it('should handle singular vs plural correctly', () => {
      const stateSingle = createMockOfflineState({
        pendingActionsCount: 1,
      });
      
      renderWithProviders(
        <OfflineIndicator variant="banner" showPendingActions />,
        { preloadedState: stateSingle }
      );

      expect(screen.getByText('1 pending action')).toBeTruthy();
    });
  });

  describe('Custom Styling', () => {
    it('should apply custom styles', () => {
      const state = createMockOfflineState();
      const customStyle = { backgroundColor: 'red' };
      
      renderWithProviders(
        <OfflineIndicator variant="chip" style={customStyle} />,
        { preloadedState: state }
      );

      const indicator = screen.getByText('Offline').parent;
      expect(indicator).toHaveStyle(customStyle);
    });

    it('should apply custom text styles', () => {
      const state = createMockOfflineState();
      const customTextStyle = { fontSize: 16, color: 'blue' };
      
      renderWithProviders(
        <OfflineIndicator variant="inline" textStyle={customTextStyle} />,
        { preloadedState: state }
      );

      const text = screen.getByText('Offline');
      expect(text).toHaveStyle(customTextStyle);
    });
  });

  describe('Custom Messages', () => {
    it('should show custom offline message', () => {
      const state = createMockOfflineState();
      const customMessage = 'Internet connection lost';
      
      renderWithProviders(
        <OfflineIndicator variant="banner" offlineMessage={customMessage} />,
        { preloadedState: state }
      );

      expect(screen.getByText(customMessage)).toBeTruthy();
    });

    it('should show custom online message', () => {
      const state = createMockOfflineState({
        isOnline: true,
      });
      const customMessage = 'Connected to internet';
      
      renderWithProviders(
        <OfflineIndicator 
          variant="banner" 
          onlineMessage={customMessage} 
          showWhenOnline 
        />,
        { preloadedState: state }
      );

      expect(screen.getByText(customMessage)).toBeTruthy();
    });

    it('should show custom sync message', () => {
      const state = createMockOfflineState({
        isOnline: true,
        syncInProgress: true,
      });
      const customMessage = 'Synchronizing data...';
      
      renderWithProviders(
        <OfflineIndicator 
          variant="banner" 
          syncMessage={customMessage} 
          showSyncProgress 
        />,
        { preloadedState: state }
      );

      expect(screen.getByText(customMessage)).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    it('should handle missing offline state gracefully', () => {
      renderWithProviders(
        <OfflineIndicator variant="chip" />,
        { preloadedState: {} }
      );

      // Should not crash and should handle undefined state
      expect(screen.queryByText('Offline')).toBeFalsy();
    });

    it('should handle invalid variant gracefully', () => {
      const state = createMockOfflineState();
      
      renderWithProviders(
        <OfflineIndicator variant="invalid" as any />,
        { preloadedState: state }
      );

      // Should fallback to a default variant or handle gracefully
      expect(screen.getByTestId('offline-indicator')).toBeTruthy();
    });
  });
});