import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { guardarTokenNotificacionAPI } from '@/services/api';

/** Pide permiso y registra el token Expo en el perfil autenticado. */
export async function registrarNotificaciones(): Promise<void> {
  if (!Device.isDevice) return;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notificaciones',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    let permiso = await Notifications.getPermissionsAsync();
    if (!permiso.granted) {
      permiso = await Notifications.requestPermissionsAsync();
    }
    if (!permiso.granted) return;

    const projectId =
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
      (Constants.expoConfig?.extra?.eas?.projectId as string | undefined);
    const respuesta = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    await guardarTokenNotificacionAPI(respuesta.data);
  } catch (error) {
    // El acceso a la cuenta no se bloquea si el dispositivo no puede obtener
    // el token (por ejemplo, si aún falta asociar el proyecto de Expo).
    console.warn(
      'No se pudo registrar el dispositivo para recibir notificaciones.',
      error,
    );
  }
}
