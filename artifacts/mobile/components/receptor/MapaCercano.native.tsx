import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import type { LoteCercano } from '@workspace/api-client-react';

interface Props {
  latitudReceptor: number;
  longitudReceptor: number;
  radioKm: number;
  lotes: LoteCercano[];
  seleccionado: string | null;
  colorReceptor: string;
  colorSemaforo: (semaforo: LoteCercano['semaforo']) => string;
  alSeleccionar: (id: string) => void;
}

export function MapaCercano({
  latitudReceptor,
  longitudReceptor,
  radioKm,
  lotes,
  seleccionado,
  colorReceptor,
  colorSemaforo,
  alSeleccionar,
}: Props) {
  const region: Region = {
    latitude: latitudReceptor,
    longitude: longitudReceptor,
    latitudeDelta: Math.max(0.08, radioKm * 0.025),
    longitudeDelta: Math.max(0.08, radioKm * 0.025),
  };

  return (
    <View style={styles.marco} testID="mapa-lotes-cercanos">
      <MapView initialRegion={region} style={styles.mapa}>
        <Marker
          coordinate={{ latitude: latitudReceptor, longitude: longitudReceptor }}
          pinColor={colorReceptor}
          title="Tu organización"
          zIndex={2}
        />
        {lotes.map((lote) => (
          <Marker
            key={lote.id}
            coordinate={{ latitude: lote.latitud, longitude: lote.longitud }}
            pinColor={colorSemaforo(lote.semaforo)}
            title={lote.producto}
            description={`${lote.donador_nombre} · ${lote.distancia_km.toFixed(1)} km`}
            onPress={() => alSeleccionar(lote.id)}
            zIndex={seleccionado === lote.id ? 1 : 0}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { height: 340, overflow: 'hidden', borderRadius: 18 },
  mapa: { flex: 1 },
});
