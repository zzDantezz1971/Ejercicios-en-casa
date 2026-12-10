# Reglas de R8 para la versión de Google Play (minifyEnabled en build.gradle).
# Capacitor y sus plugins ya traen las suyas (mantienen las clases de los plugins y sus métodos @PluginMethod).

# Nuestros plugins nativos (KasaNative, KasaHealth) y las pantallas: se llaman desde la web o desde el manifiesto.
-keep class cat.exercicisacasa.app.** { *; }

# Números de línea en los informes de errores de Play Console (el archivo de desofuscación va dentro del .aab).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
