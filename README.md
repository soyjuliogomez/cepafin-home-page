# Cepafin · Página de inicio

Abre `index.html` en un navegador actual. El enlace **Cepa cards** del primer menú lleva a la sección. La página conserva el inicio, el cotizador de demostración y la navegación. No hay compilación ni dependencias de red.

## Cambiar de idioma

A la izquierda de **Sign up** o **Regístrate**, abre el botón de la bandera y elige **English** o **Español**. En pantallas pequeñas se ocultan las siglas. También puedes abrir el menú con Intro, recorrer las opciones con las flechas y cerrarlo con Esc.

El idioma inicial es inglés. La preferencia se guarda en el navegador con la clave `cepafin.language` si el almacenamiento local está disponible. Cambiar de idioma conserva la cotización, el país de destino, la tarjeta elegida y los ajustes de animación. Las cantidades mantienen el formato de EE. UU. en ambos idiomas.

En `index.html`, los atributos `data-es`, `data-es-label`, `data-es-title` y `data-es-placeholder` contienen las traducciones de textos y etiquetas. Los componentes con contenido dinámico usan `locale.text` y `locale.onChange` de `locale.js`.

## Probar la interacción

- Haz clic en cualquiera de las tres tarjetas o elige un color. Las flechas recorren los diseños.
- Arrastra en horizontal y vertical para girar sobre los ejes Y y X. Mantén Mayús al arrastrar en horizontal para girar sobre Z.
- Con la tarjeta enfocada, usa las flechas para girar, Mayús y una flecha para el eje Z, Intro o Espacio para dar la vuelta e Inicio para restablecer la vista.
- **Flip card** muestra el otro lado. El botón de reinicio o el doble clic recuperan la posición inicial.
- **Virtual** indica disponibilidad actual. **Physical** muestra el chip, el aviso de próximo lanzamiento y el formulario **Join the waitlist**.

## Ajustar el flujo de luz

Abre **Personalizar** (**Customize** en inglés) en la esquina inferior izquierda. En el móvil, toca el icono de ajustes en esa misma esquina. En **Flujo de luz** puedes cambiar la animación mientras la ves.

- **Líneas por lado** controla cuántas líneas recorren cada borde, de 0 a 6.
- **Líneas centrales por segundo** ajusta la frecuencia media de las estelas interiores. En pantallas estrechas se reduce para mantener el texto legible.
- **Gravedad** controla cuánto se desaceleran al subir. Con 0 mantienen la velocidad.
- **Ancho del tramo lejano** acerca la parte inferior del recorrido al ensancharla.

**Restablecer valores** recupera la configuración inicial. En la página principal los ajustes duran hasta que recargas la página. Para cambiar los valores iniciales del sitio, edita `FLOW_CONFIG` al principio de `trails.js`. El panel respeta la preferencia de reducir movimiento.

## Lista de espera de la tarjeta física

Al abrir el archivo HTML directamente, el formulario funciona como demostración. Valida el correo y permite repetir la prueba. No registra direcciones, no hace peticiones y no incorpora el correo a las copias del editor.

Para guardar inscripciones en una base de datos local, abre la raíz del repositorio y ejecuta `python3 server.py`. El servidor usa únicamente la biblioteca estándar de Python 3. Abre la dirección que muestra la terminal y elige **Physical**. Usa `python3 server.py --port 8081` si quieres otro puerto.

- El servicio `POST /api/waitlist` recibe un JSON con una sola propiedad `email`. El formulario comprueba la dirección antes de enviarla y el servidor vuelve a validarla. Solo se confirma la inscripción cuando el servidor responde que se guardó.
- La tabla `physical_card_waitlist` almacena el correo y la fecha UTC del primer registro. Repetir la misma dirección, incluso cambiando las mayúsculas, conserva la inscripción inicial. Los fallos de conexión permiten reintentar.
- SQLite guarda los datos en `~/.cepafin/waitlist.sqlite3`. Para usar otro archivo, define la variable de entorno `CEPA_WAITLIST_DB` con una ruta privada y persistente fuera de la web.
- Para consultar la lista desde la terminal usa `python3 server.py --export`. Para generar un archivo privado puedes dirigir esa salida JSON a una ruta fuera del sitio. Evita compartir la exportación o incluirla en Git.
- Las pruebas del servidor se ejecutan con `python3 -m unittest test_waitlist`. Usan una base temporal.

### Al publicar

El alojamiento debe ejecutar la aplicación WSGI `server:application` con almacenamiento persistente o atender la misma ruta desde un servicio equivalente. En un alojamiento exclusivamente estático, el archivo HTML por sí solo no registra correos. El servidor de desarrollo solo escucha en el equipo local.

Las inscripciones se guardan para el aviso de lanzamiento de la tarjeta física. El envío de avisos queda pendiente de configurar con la herramienta de correo de Cepa cuando se defina el lanzamiento.

## Sustituir los diseños

1. Exporta cada cara como SVG, PNG, JPG o WebP horizontal. Una mesa de trabajo de 856 × 540 px o 1712 × 1080 px funciona bien. El componente recorta las esquinas e ilumina las caras. Deja las sombras exteriores y los reflejos fuera del archivo.
2. Sustituye los SVG de `assets/cards/` conservando el nombre, o modifica las rutas de `designs` en `cards.js`. Las parejas se llaman coral, orchid y midnight. El sufijo `-back` identifica el reverso.
3. Modifica `title` y `color` para actualizar el nombre accesible, la muestra de color y el canto. Las rutas `front` y `back` se usan para ambas modalidades. Puedes personalizar cualquiera de las cuatro caras de forma independiente.

Ejemplo de una entrada del arreglo para usar un frente físico con el chip ya dibujado

```js
{
  title: 'Coral',
  color: '#f75364',
  front: 'assets/cards/coral.svg',
  back: 'assets/cards/coral-back.svg',
  physicalFront: 'assets/cards/coral-physical.webp',
  chip: false
}
```

Las otras propiedades opcionales son `physicalBack`, `virtualFront` y `virtualBack`. Si el frente físico no incluye el chip, deja `chip` en `true`. Usa solo diseños de demostración con datos ficticios.

## Ajustes visuales

- **Titular.** El hero alterna Send., Grow. y Build. en ese orden. En español alterna Envía., Crece. y Construye. Para ajustar el tiempo por palabra cambia `--word-interval` en `hero.css`. El valor inicial es 2,5 segundos. Si el dispositivo solicita reducir el movimiento, solo se muestra Send.

- **Volumen e iluminación.** `cards.js` usa 10 unidades de escena por milímetro. El modelo representa 85,60 × 53,98 × 0,76 mm, con esquinas de 3,18 mm. Las dos caras y el canto se proyectan en perspectiva con CSS 3D. La posición de `light` está fija en la escena. La orientación de la tarjeta determina la intensidad, el brillo y la sombra. La escala de pantalla cambia según el contenedor.
- **Cristal.** `cards.css` controla el panel, sus reflejos y el desenfoque. `assets/cards/liquid.svg` dibuja las formas del fondo. Un único lienzo animado recorre la sección y el hero.
- **Estelas.** En `FLOW_CONFIG`, los controles del panel corresponden a `linesPerSide`, `centerRate`, `gravity` y `farWidthRatio`, en ese orden.
- **Texto.** La versión inicial está en `index.html`. Los mensajes del selector están al final de `cards.js`.

## Vista previa editable

Descarga [Cepa-Cards-3D.html](preview/Cepa-Cards-3D.html) y ábrelo en un navegador. Además de los ajustes del flujo de luz de la página principal, esta versión de **Personalizar** permite cambiar las imágenes de cada tarjeta y guardar una copia independiente con todos los ajustes.

Para regenerar la vista previa después de editar la web, ejecuta `python3 review-tools/pack.py` desde la raíz del repositorio. El [editor](review-tools/README.md) funciona sin conexión y utiliza una inscripción de demostración.
