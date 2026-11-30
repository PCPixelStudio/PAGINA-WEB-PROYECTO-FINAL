# Tipografias

La pila activa de `--font-display` y `--font-body` usa fuentes del sistema para
mantener una lectura formal y no depender de descargas ni de rutas locales.
Las familias BBH Bogle y Quantico que ya estaban en el proyecto tienen un
caracter arcade/tecnico y se han dejado fuera de la tipografia global.

## Envato

La busqueda facilitada abre **Raw Pixel - Bitmap Pixel Font**, de HamzStudio.
Incluye fuente web, dos estilos estaticos y soporte para espanol, pero su
tratamiento bitmap/decorativo no es adecuado para texto editorial ni para el
cuerpo de la web. No descargarla como reemplazo de la pila global. Si se desea
usar como acento pixelado, limitarla a etiquetas o piezas promocionales.

Cuando exista una descarga autorizada, extraer el archivo web `.woff2` (mejor
opcion) o `.ttf` aqui con estos nombres:

- `fonts/raw-pixel-regular.woff2`
- `fonts/raw-pixel-regular.ttf`

No se declara `@font-face` hasta que al menos uno de esos archivos exista, para
evitar solicitudes 404. Entonces se puede enlazar con:

```css
@font-face {
  font-family: "Raw Pixel";
  src: url("fonts/raw-pixel-regular.woff2") format("woff2");
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
```

Si solo se dispone de `.ttf`, sustituir la linea `src` por:

```css
src: url("fonts/raw-pixel-regular.ttf") format("truetype");
```

Mantener siempre el respaldo del sistema en las variables CSS. Conservar junto
a la descarga la licencia de Envato aplicable al proyecto.