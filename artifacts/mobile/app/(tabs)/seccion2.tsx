import React from 'react';
import { PantallaMarcador } from '@/components/PantallaMarcador';
import { useSesion } from '@/context/SessionContext';

export default function SegundaSeccion() {
  const { sesion } = useSesion();
  const donador = sesion?.usuario.rol === 'donador';
  return (
    <PantallaMarcador
      titulo={donador ? 'Inventario' : 'Cerca de mí'}
      fase={donador ? 'Fase 5' : 'Fase 6'}
      detalle={
        donador
          ? 'Aquí podrás revisar los alimentos disponibles de tu organización.'
          : 'Aquí podrás encontrar donaciones y organizaciones cercanas.'
      }
      icono={donador ? 'archive' : 'map-pin'}
    />
  );
}
