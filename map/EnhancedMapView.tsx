import React, {useState, useRef, useEffect, useMemo} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import {
  Surface,
  Text,
  IconButton,
  Chip,
  FAB,
  Portal,
  Modal,
  Button,
} from 'react-native-paper';
import MapView, {
  Marker,
  Region,
  PROVIDER_GOOGLE,
  Callout,
  Circle,
} from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {theme} from '@utils/theme';
import {locationService} from '@services/location/LocationService';
import {VolunteerOpportunity, CommunityEvent, OpportunityCategory, Location} from '@types/index';

export interface MapItem {
  id: string;
  title: string;
  description: string;
  location: Location;
  category: string;
  type: 'opportunity' | 'event';
  isUrgent?: boolean;
  status?: string;
  date?: string;
}

interface EnhancedMapViewProps {
  items: MapItem[];
  initialRegion?: Region;
  onItemPress?: (item: MapItem) => void;
  onMapPress?: (coordinate: {latitude: number; longitude: number}) => void;
  showUserLocation?: boolean;
  showRadius?: boolean;
  radiusInKm?: number;
  userLocation?: {latitude: number; longitude: number};
  filterCategories?: string[];
  showFilters?: boolean;
  enableClustering?: boolean;
  style?: any;
}

const {width} = Dimensions.get('window');

const EnhancedMapView: React.FC<EnhancedMapViewProps> = ({
  items,
  initialRegion,
  onItemPress,
  onMapPress,
  showUserLocation = true,
  showRadius = false,
  radiusInKm = 25,
  userLocation,
  filterCategories,
  showFilters = false,
  enableClustering = true,
  style,
}) => {
  const mapRef = useRef<MapView>(null);
  
  const [region, setRegion] = useState<Region>(
    initialRegion || {
      latitude: 37.78825,
      longitude: -122.4324,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    }
  );
  
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{latitude: number; longitude: number} | null>(
    userLocation || null
  );

  useEffect(() => {
    if (!currentLocation) {
      getCurrentLocation();
    }
  }, []);

  useEffect(() => {
    if (items.length > 0) {
      fitToItems();
    }
  }, [items]);

  const getCurrentLocation = async () => {
    try {
      const hasPermission = await locationService.checkLocationPermission();
      
      if (!hasPermission) {
        const granted = await locationService.requestLocationPermission();
        if (!granted) return;
      }

      const location = await locationService.getCurrentLocation();
      setCurrentLocation(location);
      
      if (!initialRegion && items.length === 0) {
        const newRegion = {
          ...location,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        };
        setRegion(newRegion);
        mapRef.current?.animateToRegion(newRegion, 1000);
      }
    } catch (error) {
      console.error('Error getting current location:', error);
    }
  };

  const fitToItems = () => {
    if (items.length === 0) return;

    const coordinates = items.map(item => ({
      latitude: item.location.latitude,
      longitude: item.location.longitude,
    }));

    // Add user location if available
    if (currentLocation) {
      coordinates.push(currentLocation);
    }

    mapRef.current?.fitToCoordinates(coordinates, {
      edgePadding: {top: 50, right: 50, bottom: 50, left: 50},
      animated: true,
    });
  };

  const filteredItems = useMemo(() => {
    if (selectedCategories.length === 0) return items;
    return items.filter(item => selectedCategories.includes(item.category));
  }, [items, selectedCategories]);

  const availableCategories = useMemo(() => {
    const categories = new Set(items.map(item => item.category));
    return Array.from(categories);
  }, [items]);

  const getMarkerColor = (category: string, type: 'opportunity' | 'event'): string => {
    if (type === 'event') {
      switch (category.toLowerCase()) {
        case 'workshop':
          return '#4CAF50';
        case 'networking':
          return '#2196F3';
        case 'fundraiser':
          return '#FF9800';
        case 'community_meeting':
        case 'community meeting':
          return '#9C27B0';
        case 'social_gathering':
        case 'social gathering':
          return '#E91E63';
        default:
          return '#607D8B';
      }
    } else {
      switch (category.toLowerCase()) {
        case 'education':
          return '#4CAF50';
        case 'environment':
          return '#8BC34A';
        case 'health':
          return '#FF5722';
        case 'community_service':
        case 'community service':
          return '#2196F3';
        case 'disaster_relief':
        case 'disaster relief':
          return '#F44336';
        case 'elderly_care':
        case 'elder care':
          return '#9C27B0';
        case 'youth_mentoring':
        case 'youth mentoring':
          return '#FF9800';
        case 'food_assistance':
        case 'food assistance':
          return '#795548';
        default:
          return theme.colors.primary;
      }
    }
  };

  const getMarkerIcon = (type: 'opportunity' | 'event'): string => {
    return type === 'opportunity' ? 'hand-heart' : 'calendar';
  };

  const handleMarkerPress = (item: MapItem) => {
    onItemPress?.(item);
  };

  const handleMyLocationPress = () => {
    if (currentLocation) {
      const newRegion = {
        ...currentLocation,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };
      mapRef.current?.animateToRegion(newRegion, 1000);
    } else {
      getCurrentLocation();
    }
  };

  const toggleCategoryFilter = (category: string) => {
    setSelectedCategories(prev => {
      if (prev.includes(category)) {
        return prev.filter(c => c !== category);
      } else {
        return [...prev, category];
      }
    });
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setShowFilterModal(false);
  };

  const CustomMarker = ({item}: {item: MapItem}) => (
    <Marker
      coordinate={{
        latitude: item.location.latitude,
        longitude: item.location.longitude,
      }}
      onPress={() => handleMarkerPress(item)}
      pinColor={getMarkerColor(item.category, item.type)}
      identifier={item.id}>
      
      <Callout tooltip>
        <Surface style={styles.callout}>
          <View style={styles.calloutHeader}>
            <Icon
              name={getMarkerIcon(item.type)}
              size={16}
              color={getMarkerColor(item.category, item.type)}
            />
            <Text variant="titleSmall" style={styles.calloutTitle} numberOfLines={1}>
              {item.title}
            </Text>
          </View>
          
          <Text variant="bodySmall" style={styles.calloutDescription} numberOfLines={2}>
            {item.description}
          </Text>
          
          <View style={styles.calloutFooter}>
            <Chip
              compact
              style={[
                styles.calloutCategory,
                {backgroundColor: getMarkerColor(item.category, item.type) + '20'}
              ]}
              textStyle={{color: getMarkerColor(item.category, item.type), fontSize: 10}}>
              {item.category.replace('_', ' ')}
            </Chip>
            
            {item.isUrgent && (
              <Chip
                compact
                icon="alert"
                style={styles.calloutUrgent}
                textStyle={{color: theme.colors.error, fontSize: 10}}>
                Urgent
              </Chip>
            )}
          </View>
        </Surface>
      </Callout>
    </Marker>
  );

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        region={region}
        onRegionChange={setRegion}
        onPress={onMapPress ? (e) => onMapPress(e.nativeEvent.coordinate) : undefined}
        showsUserLocation={showUserLocation}
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}>
        
        {/* Render filtered items */}
        {filteredItems.map((item) => (
          <CustomMarker key={item.id} item={item} />
        ))}
        
        {/* Show radius circle around user location */}
        {showRadius && currentLocation && (
          <Circle
            center={currentLocation}
            radius={radiusInKm * 1000} // Convert km to meters
            strokeColor={theme.colors.primary + '40'}
            fillColor={theme.colors.primary + '10'}
            strokeWidth={2}
          />
        )}
      </MapView>

      {/* Map Controls */}
      <View style={styles.controls}>
        <View style={styles.topControls}>
          {showFilters && availableCategories.length > 0 && (
            <IconButton
              icon="filter-variant"
              mode="contained"
              iconColor={selectedCategories.length > 0 ? theme.colors.primary : theme.colors.text}
              containerColor={theme.colors.surface}
              onPress={() => setShowFilterModal(true)}
              style={styles.controlButton}
            />
          )}
        </View>
        
        <View style={styles.bottomControls}>
          <IconButton
            icon="crosshairs-gps"
            mode="contained"
            iconColor={theme.colors.primary}
            containerColor={theme.colors.surface}
            onPress={handleMyLocationPress}
            style={styles.controlButton}
          />
          
          <IconButton
            icon="fit-to-page"
            mode="contained"
            iconColor={theme.colors.text}
            containerColor={theme.colors.surface}
            onPress={fitToItems}
            style={styles.controlButton}
          />
        </View>
      </View>

      {/* Map Info */}
      <Surface style={styles.mapInfo}>
        <Text variant="bodyMedium" style={styles.mapInfoText}>
          {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'} shown
          {selectedCategories.length > 0 && ` (${selectedCategories.length} filters applied)`}
        </Text>
      </Surface>

      {/* Filter Modal */}
      <Portal>
        <Modal
          visible={showFilterModal}
          onDismiss={() => setShowFilterModal(false)}
          contentContainerStyle={styles.filterModal}>
          <Surface style={styles.filterContainer}>
            <Text variant="titleMedium" style={styles.filterTitle}>
              Filter by Category
            </Text>
            
            <View style={styles.categoriesContainer}>
              {availableCategories.map(category => (
                <Chip
                  key={category}
                  selected={selectedCategories.includes(category)}
                  onPress={() => toggleCategoryFilter(category)}
                  style={styles.categoryChip}>
                  {category.replace('_', ' ')}
                </Chip>
              ))}
            </View>
            
            <View style={styles.filterActions}>
              <Button mode="outlined" onPress={clearFilters}>
                Clear All
              </Button>
              <Button
                mode="contained"
                onPress={() => setShowFilterModal(false)}>
                Apply Filters
              </Button>
            </View>
          </Surface>
        </Modal>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    top: 50,
    right: theme.spacing.md,
    bottom: 100,
    justifyContent: 'space-between',
  },
  topControls: {
    alignItems: 'flex-end',
  },
  bottomControls: {
    alignItems: 'flex-end',
  },
  controlButton: {
    ...theme.shadows.small,
    marginBottom: theme.spacing.sm,
  },
  mapInfo: {
    position: 'absolute',
    bottom: theme.spacing.lg,
    left: theme.spacing.md,
    right: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.roundness,
    ...theme.shadows.small,
  },
  mapInfoText: {
    textAlign: 'center',
    color: theme.colors.text,
    fontWeight: '500',
  },
  callout: {
    width: width * 0.7,
    padding: theme.spacing.sm,
    borderRadius: theme.roundness,
    ...theme.shadows.small,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  calloutTitle: {
    flex: 1,
    marginLeft: theme.spacing.xs,
    color: theme.colors.text,
    fontWeight: '600',
  },
  calloutDescription: {
    color: theme.colors.text,
    opacity: 0.8,
    marginBottom: theme.spacing.sm,
  },
  calloutFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calloutCategory: {
    marginRight: theme.spacing.xs,
  },
  calloutUrgent: {
    backgroundColor: theme.colors.error + '20',
  },
  filterModal: {
    margin: theme.spacing.lg,
  },
  filterContainer: {
    padding: theme.spacing.lg,
    borderRadius: theme.roundness * 2,
  },
  filterTitle: {
    color: theme.colors.text,
    fontWeight: 'bold',
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.xl,
  },
  categoryChip: {
    marginRight: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  filterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
});

export default EnhancedMapView;