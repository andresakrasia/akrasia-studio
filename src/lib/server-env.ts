// Entorno del servidor en tiempo de ejecución. En la compilación de producción,
// `import.meta.env` como objeto completo solo conserva las claves privadas citadas
// literalmente en cada archivo, así que pasarlo entero a un lector de configuración
// pierde el resto. El proceso Node sí tiene todas las variables del servicio.
export function serverEnv(): Record<string, any> {
  return { ...import.meta.env, ...process.env };
}
