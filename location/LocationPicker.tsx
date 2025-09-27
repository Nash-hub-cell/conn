import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import {
  Surface,
  Text,
  Button,
  IconButton,
  Portal,
  Modal,
  TextInput,
  List,
  Divider,
  ActivityIndicator,
} from 'react-native-paper';
import MapView, {Marker, Region, PROVIDER_GOOGLE} from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {theme} from '@utils/theme';
import {locationService, GeocodeResult} from '@services/location/LocationService';
import {Location} from '@types/index';

interface LocationPickerProps {
  visible: boolean;
  onDismiss: () => void;
  onLocationSelect: (location: Location) => void;
  initialLocation?: Location;
  title?: string;
  searchPlaceholder?: string;
}

const {width, height} = Dimensions.get('window');
const ASPECT_RATIO = width / height;
const LATITUDE_DELTA = 0.0922;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const LocationPicker: React.FC<LocationPickerProps> = ({
  visible,
  onDismiss,
  onLocationSelect,
  initialLocation,
  title = 'Select Location',
  searchPlaceholder = 'Search for an address...',
}) => {
  const mapRef = useRef<MapView>(null);
  
  const [region, setRegion] = useState<Region>({
    latitude: initialLocation?.latitude || 37.78825,
    longitude: initialLocation?.longitude || -122.4324,
    latitudeDelta: LATITUDE_DELTA,
    longitudeDelta: LONGITUDE_DELTA,
  });
  
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(
    initialLocation || null
  );
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [currentAddress, setCurrentAddress] = useState(
    initialLocation?.address || ''
  );

  useEffect(() => {
    if (visible) {
      initializeLocation();
    }
  }, [visible]);

  useEffect(() => {
    if (searchQuery.length > 2) {
      searchPlaces();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const initializeLocation = async () => {
    try {
      const hasPermission = await locationService.checkLocationPermission();
      
      if (!hasPermission) {
        const granted = await locationService.requestLocationPermission();
        if (!granted) {
          locationService.showLocationPermissionAlert();
          return;
        }
      }

      if (!initialLocation) {
        const currentLocation = await locationService.getCurrentLocation();
        const newRegion = {
          ...currentLocation,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        };
        
        setRegion(newRegion);
        
        // Get address for current location
        try {
          const addressResult = await locationService.reverseGeocode(
            currentLocation.latitude,
            currentLocation.longitude
          );
          setCurrentAddress(addressResult.address);
        } catch (error) {
          console.error('Reverse geocoding error:', error);
        }
      }
    } catch (error) {
      console.error('Location initialization error:', error);
      Alert.alert('Error', 'Failed to get your current location');
    }
  };

  const searchPlaces = async () => {
    if (isSearching) return;
    
    setIsSearching(true);
    try {
      const results = await locationService.getPlaceSuggestions(searchQuery, {
        latitude: region.latitude,
        longitude: region.longitude,
      });
      setSearchResults(results);
    } catch (error) {
      console.error('Places search error:', error);
      setSearchResults([]);
    }
    setIsSearching(false);
  };

  const selectSearchResult = async (prediction: any) => {
    setShowSearch(false);
    setSearchQuery('');
    
    try {
      const placeDetails = await locationService.getPlaceDetails(prediction.place_id);
      const location = placeDetails.geometry.location;
      
      const newRegion = {
        latitude: location.lat,
        longitude: location.lng,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      };
      
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
      
      // Parse address components
      const components = placeDetails.address_components;
      const addressData = parseAddressComponents(components);
      
      const selectedLoc: Location = {
        latitude: location.lat,
        longitude: location.lng,
        address: placeDetails.formatted_address,
        city: addressData.city,
        state: addressData.state,
        zipCode: addressData.zipCode,
      };
      
      setSelectedLocation(selectedLoc);
      setCurrentAddress(selectedLoc.address);
    } catch (error) {
      console.error('Error selecting search result:', error);
      Alert.alert('Error', 'Failed to select location');
    }
  };

  const parseAddressComponents = (components: any[]) => {
    let city = '';
    let state = '';
    let zipCode = '';
    
    components.forEach(component => {
      const types = component.types;
      
      if (types.includes('locality')) {
        city = component.long_name;
      } else if (types.includes('administrative_area_level_1')) {
        state = component.short_name;
      } else if (types.includes('postal_code')) {
        zipCode = component.long_name;
      }
    });
    
    return {city, state, zipCode};
  };

  const onMapPress = async (event: any) => {
    const coordinate = event.nativeEvent.coordinate;
    
    try {
      const addressResult = await locationService.reverseGeocode(
        coordinate.latitude,
        coordinate.longitude
      );
      
      const location: Location = {
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        address: addressResult.address,
        city: addressResult.city,
        state: addressResult.state,
        zipCode: addressResult.zipCode,
      };
      
      setSelectedLocation(location);
      setCurrentAddress(location.address);
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      // Still allow selection even if reverse geocoding fails
      const location: Location = {
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        address: `${coordinate.latitude.toFixed(6)}, ${coordinate.longitude.toFixed(6)}`,
        city: '',
        state: '',
        zipCode: '',
      };
      
      setSelectedLocation(location);
      setCurrentAddress(location.address);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const hasPermission = await locationService.checkLocationPermission();
      if (!hasPermission) {
        locationService.showLocationPermissionAlert();
        return;
      }

      const currentLocation = await locationService.getCurrentLocation();
      const newRegion = {
        ...currentLocation,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      };
      
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
      
      // Get address for current location
      try {
        const addressResult = await locationService.reverseGeocode(
          currentLocation.latitude,
          currentLocation.longitude
        );
        
        const location: Location = {
          ...currentLocation,
          address: addressResult.address,
          city: addressResult.city,
          state: addressResult.state,
          zipCode: addressResult.zipCode,
        };
        
        setSelectedLocation(location);
        setCurrentAddress(location.address);
      } catch (error) {
        console.error('Reverse geocoding error:', error);
      }
    } catch (error) {
      console.error('Get current location error:', error);
      Alert.alert('Error', 'Failed to get your current location');
    }
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      onDismiss();
    } else {
      Alert.alert('Please select a location', 'Tap on the map or search for an address');
    }
  };

  const renderSearchResult = ({item}: {item: any}) => (
    <TouchableOpacity onPress={() => selectSearchResult(item)}>
      <List.Item
        title={item.structured_formatting.main_text}
        description={item.structured_formatting.secondary_text}
        left={(props) => <List.Icon {...props} icon="map-marker" />}
        style={styles.searchResultItem}
      />
    </TouchableOpacity>
  );

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.modal}>
        <Surface style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text variant="titleLarge" style={styles.title}>
              {title}
            </Text>
            <IconButton
              icon="close"
              onPress={onDismiss}
              iconColor={theme.colors.text}
            />
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <TextInput
              mode="outlined"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setShowSearch(true)}
              left={<TextInput.Icon icon="magnify" />}
              right={
                searchQuery.length > 0 ? (
                  <TextInput.Icon
                    icon="close"
                    onPress={() => {
                      setSearchQuery('');
                      setShowSearch(false);
                    }}
                  />
                ) : undefined
              }
              style={styles.searchInput}
            />
          </View>

          {/* Search Results Overlay */}
          {showSearch && (
            <Surface style={styles.searchResults}>
              {isSearching ? (
                <View style={styles.searchLoading}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text variant="bodyMedium" style={styles.searchLoadingText}>
                    Searching...
                  </Text>
                </View>
              ) : searchResults.length > 0 ? (
                <FlatList
                  data={searchResults}
                  renderItem={renderSearchResult}
                  keyExtractor={(item) => item.place_id}
                  ItemSeparatorComponent={() => <Divider />}
                  style={styles.searchResultsList}
                />
              ) : searchQuery.length > 2 ? (
                <View style={styles.noResults}>
                  <Text variant="bodyMedium" style={styles.noResultsText}>
                    No results found
                  </Text>
                </View>
              ) : null}
            </Surface>
          )}

          {/* Map */}
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              region={region}
              onRegionChange={setRegion}
              onPress={onMapPress}
              showsUserLocation={true}
              showsMyLocationButton={false}>
              
              {selectedLocation && (
                <Marker
                  coordinate={{
                    latitude: selectedLocation.latitude,
                    longitude: selectedLocation.longitude,
                  }}
                  title="Selected Location"
                  description={selectedLocation.address}
                />
              )}
            </MapView>

            {/* Map Controls */}
            <View style={styles.mapControls}>
              <IconButton
                icon="crosshairs-gps"
                mode="contained"
                iconColor={theme.colors.primary}
                containerColor={theme.colors.surface}
                onPress={getCurrentLocation}
                style={styles.locationButton}
              />
            </View>
          </View>

          {/* Selected Address Display */}
          {currentAddress && (
            <Surface style={styles.selectedAddress}>
              <Icon name="map-marker" size={20} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={styles.addressText}>
                {currentAddress}
              </Text>
            </Surface>
          )}

          {/* Action Buttons */}
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={onDismiss}
              style={styles.cancelButton}>
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleConfirm}
              disabled={!selectedLocation}
              style={styles.confirmButton}>
              Confirm Location
            </Button>
          </View>
        </Surface>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modal: {
    margin: 0,
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.disabled,
  },
  title: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  searchContainer: {
    padding: theme.spacing.md,
    paddingBottom: 0,
  },
  searchInput: {
    backgroundColor: theme.colors.surface,
  },
  searchResults: {
    position: 'absolute',
    top: 120,
    left: theme.spacing.md,
    right: theme.spacing.md,
    maxHeight: 300,
    zIndex: 1000,
    borderRadius: theme.roundness,
    ...theme.shadows.medium,
  },
  searchLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  searchLoadingText: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.text,
  },
  searchResultsList: {
    maxHeight: 250,
  },
  searchResultItem: {
    paddingVertical: theme.spacing.sm,
  },
  noResults: {
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  noResultsText: {
    color: theme.colors.text,
    opacity: 0.6,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    bottom: theme.spacing.lg,
    right: theme.spacing.md,
  },
  locationButton: {
    backgroundColor: theme.colors.surface,
    ...theme.shadows.small,
  },
  selectedAddress: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    margin: theme.spacing.md,
    borderRadius: theme.roundness,
    ...theme.shadows.small,
  },
  addressText: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    color: theme.colors.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  cancelButton: {
    flex: 1,
    borderColor: theme.colors.disabled,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
  },
});

export default LocationPicker;