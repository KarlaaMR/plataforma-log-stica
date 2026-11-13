import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export function MapaUbicacion({
  latitud,
  longitud,
}: {
  latitud: number;
  longitud: number;
}) {
  return (
    <View style={styles.marco}>
      <MapView
        initialRegion={{
          latitude: latitud,
          longitude: longitud,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
        region={{
          latitude: latitud,
          longitude: longitud,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
        scrollEnabled={false}
        style={styles.mapa}
        zoomEnabled={false}
      >
        <Marker coordinate={{ latitude: latitud, longitude: longitud }} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { height: 190, overflow: 'hidden', borderRadius: 16 },
  mapa: { flex: 1 },
});
