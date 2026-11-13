import React from 'react';
import { PantallaMarcador } from '@/components/PantallaMarcador';
import { useSesion } from '@/context/SessionContext';

export default function TerceraSeccion() {
  const { sesion } = useSesion();
  const donador = sesion?.usuario.rol === 'donador';
  return (
    <PantallaMarcador
      titulo={donador ? 'Publicar' : 'Necesidades'}
      fase={donador ? 'Fase 5' : 'Fase 6'}
      detalle={
        donador
          ? 'Aquí podrás publicar alimentos para coordinar su entrega.'
          : 'Aquí podrás registrar las necesidades de tu organización.'
      }
      icono={donador ? 'plus-circle' : 'clipboard'}
    />
  );
}
