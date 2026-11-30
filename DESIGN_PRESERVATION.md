# Contrato de preservación visual

Visual delta: requested
Requested visual scope: selectores de moneda/idioma del header global; contenido y validación de cada trayecto; navegación primaria dentro del header; retorno de Itinerario/Mis Rutas/Notas a un panel integrado y fijo a la izquierda, usando exactamente `--workspace-panel-width` para alinear su borde derecho con el separador entre `Notas` y `Fechas del viaje`; eliminación del eje vertical y uso de divisores punteados sin picos laterales; unificación de ciudad origen con destinos; vista compacta con scrollbar visible; filas de 40 px sin reducir bandera; eliminación del país y de la fecha en el resumen de fila; campo ciudad de 126 px; Costo como único dato textualual del resumen antes de Nota / Desplegar / Cerrar; Costo de cada trayecto en `#5F5F5F` y peso bold; desplazamiento visual de 2 px hacia la izquierda del importe de cada trayecto sin mover su track ni las acciones; espaciado visual uniforme de 8 px entre Costo, Nota, Desplegar y Cerrar usando el ancho real de iconos de 14 px; autoridad final de `ItineraryCompactTen.css` para impedir que geometrías legacy de Fecha/Noches/acciones vuelvan a pisar la retícula compacta; reducción del inset lateral del itinerario; divisores limitados desde el inicio de la bandera hasta el final visual del tache de cerrar; conservación del anclaje viewport del botón global de tres puntos; ocultación temporal de la pestaña de colapso mientras está abierto el modal de detalles; mantenimiento del formulario de fechas/gastos en una superficie flotante sobre el mapa al estilo `.segnote`; aprovechamiento completo y simétrico del ancho del modal de detalles, con dos mitades iguales, fechas extendidas al ancho de cada mitad y etiquetas largas sin truncamiento innecesario; reducción del indicador visual de nota con contenido sin alterar su área clicable; sustitución de la distancia del header por el rango global de fechas del viaje inmediatamente después de `Notas`; eliminación de la sombra de la cabecera y traslado de la profundidad visual al borde derecho del panel integrado hacia el mapa; separación vertical adicional de 12 px para Nota y Detalles respecto al header; elevación de la pestaña de colapso por encima de la sombra lateral del panel; separador inferior continuo de 1 px a todo el ancho del header; centrado adaptativo de icono/concepto/importe respecto a cada campo de fecha; separación de 8 px entre el header y los desplegables de Total del viaje, Moneda e Idioma; número y bandera de cada destino en tracks independientes con un ritmo único de 10 px entre borde / arrastre / número / bandera / ciudad; track de costo compacto de 90 px; todos los iconos visibles del header desde Itinerario hasta Idioma, incluidos los chevrons de Total del viaje, Moneda e Idioma, en `#667085`; Total del viaje sin fondo de hover; opciones Moneda/Idioma con formato `código | nombre` y separadores tenues; conceptos `Vuelo/Flight` y `Otro/Other`; filas dinámicas de gastos alineadas con la misma retícula y ritmo vertical de los conceptos fijos; viewport del mapa bajo control del usuario después de la primera proyección; actualización incremental de rutas y marcadores sin frame vacío al agregar, eliminar o reordenar ciudades; rutas del mapa como línea punteada limpia sin flechas ni chevrons de dirección; botón circular de exportación PDF bajo el menú de tres puntos; acceso obligatorio con Google y cápsulas separadas de Cuenta / Guardar / ⋯ Viajes sobre el mapa exclusivamente en Itinerario y layout A4 horizontal de exportación que conserva el mapa vivo, sus países coloreados, ruta, marcadores, resumen y notas; reemplazo solicitado del panel de Itinerario por cards con una card por fila como vista predeterminada y una cuadrícula opcional de dos cards por fila, incluyendo a Ciudad origen como card, un control `Agregar ciudad` siempre arriba que sólo crea la nueva card después de seleccionar una ciudad, visuales SVG locales más representativos según la ciudad y Nota / Desplegar / Cerrar visibles sólo al hacer hover o focus en escritorio; refinamiento posterior solicitado para usar cuadrícula de dos cards como vista predeterminada, aumentar 2 px ciudad/fecha/cantidad, mostrar fechas completas en una sola línea y mantener las acciones visibles permanentemente; y conservación del resto de la arquitectura, solicitado explícitamente por el product owner.

La interfaz puede incorporar capacidades nuevas, pero el lenguaje visual de Atlas debe permanecer intacto. Los controles añadidos reutilizan componentes, dimensiones, espaciados, iconografía, dominio y persistencia ya existentes. Los cambios enumerados abajo son los deltas visuales aprobados.

## Invariantes

- No cambiar paleta, tipografías, tamaños, radios, sombras ni espaciados existentes fuera del alcance solicitado explícitamente.
- No mover, ocultar, eliminar ni redimensionar controles actuales salvo los cambios solicitados.
- No cambiar la jerarquía visual ni el comportamiento responsive fuera de las reglas adaptativas descritas aquí.
- No renombrar clases sin conservar reglas y especificidad equivalentes.
- Los nuevos controles deben reutilizar componentes, dimensiones y estados visuales existentes.
- Las reglas de accesibilidad no deben producir cambios visibles salvo foco de teclado cuando corresponda.
- Cualquier modularización CSS debe conservar el orden efectivo de las reglas y el resultado de la cascada.
- Ningún cambio visual crea una ruta paralela de dominio, autosave, Storage v4, Rules, Functions o proveedores.

## Header global y navegación

- El header global mantiene 63 px de altura y concentra marca, `Itinerario / Mis Rutas / Notas`, métricas y acciones.
- La superficie principal del header queda plana, con `box-shadow: none`. La separación inferior se dibuja mediante `.trip-summary::after` como una línea continua de 1 px y color `#eef0f2` desde `left: 0` hasta `right: 0`, garantizando que el divisor cubra todo el ancho del header y no sólo una de sus columnas; la profundidad con el mapa se expresa únicamente desde el panel integrado izquierdo.
- `Itinerario`, `Mis Rutas` y `Notas` reutilizan `activeTab`; sus iconos lineales usan `#667085`. `Mis Rutas` no muestra contador; `Notas` conserva el contador coral.
- Hover, apertura y selección de la navegación no pintan fondos ni sombras. La opción seleccionada cambia sólo el texto a gris fuerte `#5f6875`; el foco de teclado conserva outline visible.
- Un separador vertical explícito separa `Notas` de `Fechas del viaje`; el rango global es la primera información del bloque de métricas.
- Las dos primeras columnas del header (`Atlas` + navegación primaria) suman exactamente `--workspace-panel-width`; esa misma variable gobierna el panel integrado, por lo que su borde derecho coincide con el separador anterior sin offsets duplicados ni aproximaciones en píxeles.
- Las tarjetas-resumen del header conservan valor/selectores a 14 px y etiqueta secundaria a 11 px. Los iconos de Fechas del viaje, Total del viaje, Destinos/Ciudades, Noches, Moneda e Idioma usan el mismo `#667085`; también lo usan los chevrons visibles de Total del viaje, Moneda e Idioma. Los colores de textos, badges y del contenido interno del desglose no cambian por esta regla.
- `Fechas del viaje` muestra la fecha inicial y final globales derivadas de `tripSummary.startDate/endDate`; cuando no existen fechas muestra el estado traducido `Sin fechas / No dates`.
- La información de kilómetros/distancia deja de renderizarse en el header. No se agrega una métrica equivalente en otra posición.
- Los selectores de moneda e idioma usan el dropdown Atlas controlado y portalizado; no dependen del selector nativo ni añaden peticiones de red. Sus menús toman como referencia el borde inferior real de `.trip-summary` y comienzan 8 px por debajo de él, no desde el borde inferior del trigger.
- Cada opción de Moneda/Idioma se presenta como `CÓDIGO | Nombre` (por ejemplo `EUR | Euro`, `EN | Inglés`) y las filas se separan mediante una línea tenue de 1 px, sin alterar el color propio del estado seleccionado.
- `Total del viaje` vive en el header y abre el desglose canónico de `useAppEditorState`; no existe footer `Total del trayecto` dentro de cada trayecto. El desglose también deja una separación visual equivalente bajo la cabecera antes de iniciar su superficie flotante.
- `Total del viaje` no pinta fondo ni cambia de color al pasar el mouse o permanecer abierto; su interacción se comunica por el chevron y la superficie de desglose.
- El header global no forma parte de la antigua prueba de densidad equivalente al navegador al 90% y no se miniaturiza por cambios del itinerario.

## Panel integrado compartido

- En escritorio `Itinerario`, `Mis Rutas` y `Notas` vuelven a vivir en una columna integrada fija a la izquierda; el mapa ocupa únicamente la columna restante y deja de dibujarse por debajo del panel.
- El workspace usa `grid-template-columns: var(--workspace-panel-width) minmax(0, 1fr)`. No existe una segunda medida para el panel: la guía vertical del header y la del workspace son la misma.
- El panel integrado ocupa el 100% de la altura del workspace, sin esquinas flotantes ni separación lateral. Su única sombra exterior es direccional hacia la derecha, sobre el borde que mira al mapa (`8px 0 18px -14px rgba(15, 23, 42, 0.34)`); no se agrega sombra al resto de sus lados. El contenido visible comienza bajo los 63 px contractuales del header.
- El cambio es exclusivamente de geometría exterior. Las banderas conservan 30 × 20 px; el campo ciudad conserva 126 px; las filas conservan 40 px; Costo usa 90 px; Nota / Desplegar / Cerrar conservan iconos visuales de 14 px y sus separaciones aprobadas.
- No se aplica `transform: scale`, `zoom`, reducción tipográfica, compresión de iconos ni ninguna técnica para hacer que los trayectos “quepan”. Deben renderizarse a su tamaño natural para conservar nitidez y calidad.
- La antigua densidad artificial equivalente al navegador al 90% queda retirada: no se escalan ni comprimen tipografías, banderas, iconos, inputs o controles para simular zoom.
- La lista mantiene un scrollbar visible (`scrollbar-width: thin` / 7 px en WebKit) y `scrollbar-gutter: stable`; no se usa `scrollIntoView` ni se reposiciona el panel al abrir detalles.
- `editor__body` usa 0 px arriba, 8 px a la derecha, 6 px abajo y 10 px a la izquierda. La banda de origen y cada destino usa 40 px sin cambiar el tamaño interno de bandera, ciudad o acciones.
- La ciudad origen no es un bloque visual especial: usa la misma altura, tipografía, bandera, guía de ciudad, costo y acciones que cualquier destino. Como no tiene drag ni número, reserva esa huella mediante padding para que su bandera y ciudad coincidan con las guías de los destinos.
- Origen y destinos usan una banda exacta de 40 px. Todos los elementos quedan centrados verticalmente entre divisores.
- El país deja de mostrarse en la fila; sólo aparece el nombre de la ciudad. El nombre seleccionado usa 13 px / 600, una sola línea y no utiliza `translateY`, para evitar suavizado subpíxel innecesario.
- La fecha y el número de noches no aparecen en el resumen compacto. Después de la ciudad, la retícula visible contiene únicamente `Costo / Nota / Desplegar / Cerrar`.
- `ItineraryCompactTen.css` es la autoridad final de esta retícula y se carga después de `ItineraryTripHeader.css` y `FloatingItineraryPanel.css`; las reglas legacy no pueden redefinir columnas de Fecha/Noches ni volver a reservar 22 px por acción.
- En cada destino, arrastre, número, bandera y ciudad son tracks independientes: drag visual de 14 px, número de 19 px, bandera de 30 px y ciudad de 126 px. El borde izquierdo del contenido y cada transición `arrastre → número → bandera → ciudad` usan exactamente `--itinerary-compact-gap: 10px`. El drag conserva un área de captura transparente ampliada y no sacrifica usabilidad por usar su ancho visual real.
- El origen reserva 53 px antes de la bandera (`14 + 10 + 19 + 10`) para que la bandera y la ciudad permanezcan exactamente alineados con los destinos aunque no muestre drag ni número.
- El bloque `Costo / Nota / Desplegar / Cerrar` usa `width: max-content`, alineación al extremo derecho y una retícula de `90px repeat(3, 14px)`. Los tres iconos usan su ancho visual real de 14 px; no se reservan columnas artificiales de 22 px.
- El espacio visible entre el borde derecho de `Costo` y `Nota`, entre `Nota` y `Desplegar`, y entre `Desplegar` y `Cerrar` es exactamente 8 px. El conjunto conserva 4 px de padding derecho para mantener el X en la posición visual aprobada.
- Los botones icon-only pueden extender su área clicable mediante una capa transparente absoluta, pero esa capa no participa en el ancho de la retícula ni altera las distancias visuales.
- `Costo` se muestra como texto plano de 12 px / 700 y color exacto `#5F5F5F`, alineado a la derecha dentro de un track de 90 px y con `padding-right: 2px` para desplazar únicamente el importe 2 px hacia la ciudad sin mover el track ni las acciones. No utiliza pill, fondo ni borde.
- El botón de nota, el botón de desplegar y el botón eliminar/cerrar conservan el aspecto icon-only. En origen, el botón X sigue limpiando únicamente la ciudad seleccionada y no borra silenciosamente fechas, gastos o nota.
- Note marker geometry is 5px with top 3px and left -1px; sólo cambia el punto visual cuando una nota contiene información y permanece intacta la caja clicable del botón de nota.
- Al colapsar el panel, la primera columna pasa a 0 y el mapa recupera físicamente el ancho completo disponible. La pestaña de colapso se mantiene anclada al borde real de `--workspace-panel-width`; en estado visible usa `z-index: 701`, justo por encima del panel (`700`) y de su sombra, sin superar al header (`760`).

## Divisores y control de detalle

- El eje punteado vertical entre países permanece eliminado.
- Cada límite entre origen/trayecto y entre trayectos usa únicamente una línea horizontal de 1 px con el patrón `#c9ced7` durante 3 px y 4 px transparentes.
- La línea punteada comienza en `53px`, exactamente en el inicio del track independiente de bandera después de drag/número, y termina a `4px` del borde derecho de la fila, coincidiendo con el final visual del SVG del tache. El X mide visualmente 14 px y el bloque de acciones conserva 4 px de padding derecho para mantener esa guía.
- Los picos/triángulos Atlas laterales quedan eliminados. El card conserva un borde lateral limpio y una superficie blanca continua.
- La franja azul lateral introducida en una iteración anterior permanece eliminada.
- `Nota / Desplegar / Cerrar` mantienen ese orden. `Desplegar` se representa mediante `IconChevronDown` de 14 px dentro de un botón cuyo ancho visual también es 14 px.
- `Desplegar` no monta contenido inline: sigue siendo el disparador del módulo flotante de detalles sobre el mapa.

## Formulario de fechas y gastos en modal

- El formulario continúa fuera de la lista. `SegmentForm` y la fila de origen no montan `SegmentBody`/`OriginBody` debajo de la fila ni usan `aria-expanded` para este flujo.
- Aunque la fecha se elimina del resumen de cada fila, las fechas canónicas siguen editándose únicamente dentro del modal de detalles.
- Al pulsar el control Desplegar, se abre sobre el mapa una superficie `segnote segment-details-modal`, reutilizando radio, sombra, cabecera, cierre y posición del modal de notas.
- Sólo puede estar activa una superficie contextual entre nota y detalles; abrir una cierra la otra. Pulsar fuera o cerrar la cabecera descarta la superficie sin alterar datos.
- Mientras el modal de detalles está abierto, la pestaña de colapso del panel principal se oculta temporalmente y no recibe eventos; así no puede atravesar ni competir con la superficie de captura.
- El modal de un destino reutiliza el `SegmentBody` canónico y sus callbacks existentes `updateSegment`/`updateExpenses`.
- El modal del origen reutiliza `OriginBody`, `updateOriginDetails` y `updateOriginExpenses`; no crea un segmento artificial ni una ruta de persistencia distinta.
- Como el mapa ya comienza físicamente después del panel integrado, Nota y Detalles usan un gutter local de 14 px respecto al borde izquierdo del mapa. La búsqueda se centra horizontalmente dentro del ancho real de `.mappane` y no comparte ese gutter. El modal de detalles usa `min(446px, calc(100% - 28px))` en escritorio y no vuelve a restar el ancho del panel una segunda vez.
- Nota y Detalles arrancan 12 px por debajo de la cota que usaban bajo el header: `top: calc(var(--trip-header-height) + 12px)`. El panel integrado no se desplaza por este cambio y la búsqueda conserva su colocación actual.
- Fechas y conceptos comparten exactamente dos columnas `1fr / 1fr` respecto al eje central, con gap de 10 px en escritorio. Ninguna mitad puede reservar un sobrante lateral propio.
- El body del modal usa padding horizontal simétrico de 8 px. En viewports intermedios puede reducirse a 7 px y el gap central a 8 px para conservar legibilidad.
- Los contenedores de fechas y conceptos eliminan padding lateral residual y ocupan el 100% del body del modal.
- Cada control de fecha ocupa el 100% de su mitad; el trigger también fuerza `width: 100%` y el texto dispone de `calc(100% - 30px)`. Sólo se reserva el espacio real del botón de limpiar, ubicado a 5 px del borde derecho.
- Cada concepto fijo se centra como un bloque adaptativo dentro de la mitad correspondiente: icono de 18 px, etiqueta entre 64 y 82 px e importe entre 60 y 70 px, con 4 px entre tracks. El bloque usa `width: min(178px, calc(100% - 12px))`, por lo que conserva al menos 6 px de aire a cada lado cuando la mitad es estrecha y su centro coincide con el del campo de fecha superior.
- Cada concepto dinámico de `Otro/Other` reutiliza exactamente la misma retícula `18px / 64–82px / 60–70px`, el mismo ancho adaptativo máximo de 178 px y el mismo centrado de los conceptos fijos. El botón de eliminar queda fuera de esos tres tracks para no desalinear icono, texto ni importe.
- El salto vertical entre `Taxi/Comida` y el primer concepto dinámico, entre conceptos dinámicos y hacia el control para agregar otro usa exactamente `--expense-row-gap`; no existe margen especial para la sección dinámica.
- En viewports intermedios/móviles el track de importe puede reducirse hasta 60 px dentro del mismo bloque adaptativo, manteniendo el eje de cada mitad y evitando solapamientos.
- La fecha única del origen ocupa la primera celda de la misma rejilla hipotética de dos fechas, de modo que la segunda columna de conceptos mantiene la misma guía que los destinos.
- El calendario de inicio usa fecha fin como máximo y el de fin usa fecha inicio como mínimo; `SegmentBody` sigue bloqueando `startDate > endDate` también ante cambios programáticos.
- Los triggers de fecha conservan exactamente la misma altura, fondo y estados de interacción; únicamente aumenta el ancho útil de campo y texto dentro del modal.
- Las etiquetas de conceptos conservan 13 px; SVG 15 px; caja horizontal del icono 18 px; importes 12 px; prefijo monetario 11 px; `Otro/Other` 13 px. El modal no vuelve a aplicar la vieja miniaturización de `FloatingEditorPolish.css` al contenido.
- Los campos de cantidad siguen filtrando caracteres inválidos, limitan a dos decimales, presentan separador de miles y envían `number` canónico al dominio.
- `Tren` usa rojo, `Vuelo/Flight` usa morado y `Taxi` rosa; el campo persistido para vuelo continúa siendo `plane` y el de taxi continúa siendo `taxiUber`.
- `Otro/Other` sigue modificando `expenses.others` y conserva la misma rejilla; los viajes heredados con alimentos mantienen su fila de compatibilidad sin costo oculto.

## Notas, origen y acciones existentes

- Los botones de nota de origen y trayectos siguen abriendo la misma superficie `.segnote` sobre el mapa, con textarea, contador, estado de persistencia y cierre.
- El título de ciudad del modal de nota y el nombre de ciudad en resultados de autocompletado permanecen en 13 px / 600; la fila seleccionada se normaliza a la misma escala/peso para una lectura consistente.
- La nota del origen continúa en `originDetails.note`, limitada a 500 caracteres y validada por Rules v3/v4 como campo opcional.
- Los gastos del origen continúan participando en el `Total del viaje` y su desglose, sin total independiente al pie del origen.
- La edición del modal de detalles usa exactamente el mismo autosave/sync incremental que la edición inline anterior; mover la presentación no cambia el contrato persistido.
- La lista compacta no ejecuta `scrollIntoView`, no reserva `scroll-margin` y no reposiciona el panel al abrir datos.

## Resto del mapa y aplicación

## Acceso y cápsulas sobre el mapa

- El acceso con Google es obligatorio. `AuthGate` monta la app sólo con sesión; sin sesión se muestra `SignInScreen` (mapa ilustrado de fondo, tarjeta blanca de 400 px y radio 16 px en escritorio, hoja inferior a pantalla completa en móvil) con un único botón `Continuar con Google`. No hay modo exploración sin cuenta. `/share/:id` sigue siendo público.
- No existe UI de importación de viajes locales ni de "nube": los viajes se guardan en Firebase con la cuenta activa.
- En escritorio y en móvil los controles flotantes son círculos de 40 px, sin texto visible (el nombre va en `aria-label` y `title`), alineados a `right: 14px` y apilados con 10 px de separación: Cuenta con la sesión iniciada (`+14px` bajo el header; solo la foto de Google o la inicial en tinte de acento, sin nombre), Guardar (`+64px`; círculo azul `--atlas-accent`), `⋯ Viajes` (`+114px`; círculo blanco, su menú sigue abriéndose a la izquierda), PDF (`+164px`) y Compartir (`+214px`). No se usan píldoras con texto. Sombra común `0 4px 12px rgba(15, 23, 42, 0.16)`. `MapCapsules.css` se carga al final y es la autoridad de esta geometría.
- El avatar usa la foto de Google cuando existe; si no, iniciales en `#0e7fa3` sobre `#dff2f8` (tinte del acento). Nunca un color fijo ajeno a la paleta.
- El menú de cuenta se abre a la izquierda de la cápsula (`right: calc(100% + 10px)`) con avatar, nombre, correo y `Cerrar sesión`.
- En móvil (≤720 px), desde la petición del 11/11/2026, sobre el mapa solo quedan el círculo ⋯ (40 px, `+72px` bajo la cabecera, `right: 14px`, igual en Itinerario y Mis Rutas) y, en Mis Rutas, `Capas` debajo (`+122px`). Ambos son azules (`--atlas-accent`, icono blanco), como era Guardar, y se ocultan mientras hay una nota o el formulario de costos abiertos. El buscador de lugares de Mis Rutas conserva su ancho anterior y va centrado (`left/right: 38px`) por encima de ellos. La cabecera lleva a la izquierda, en lugar del logo y «Atlas», el avatar de la cuenta (34 px, foto de Google o iniciales en tinte de acento, sin fondo ni sombra; anillo de acento cuando su menú está abierto, que se abre hacia abajo alineado a la izquierda). El menú ⋯ se abre bajo su círculo y reúne Guardar, Compartir itinerario, Nuevo viaje y Viajes guardados. Guardar, PDF y Compartir como círculos se ocultan en móvil. El nombre del viaje al guardar aparece bajo la cabecera a lo ancho (10 px de margen).

## Resto del mapa y aplicación (cont.)

- `AppWorkspaceMenu` conserva su anclaje flotante fijo al viewport (posición vertical definida en Acceso y cápsulas). El panel integrado no usa `transform` en estado abierto, por lo que el botón azul de tres puntos conserva su referencia al viewport; el colapso completo del módulo izquierdo sigue liberando el mapa.
- Los overlays de nota, detalles y búsqueda viven dentro de la columna real del mapa. Nota y Detalles usan `left: 14px` desde el borde izquierdo de `.mappane`; la búsqueda usa `left: 50%` y `translateX(-50%)` dentro de esa misma columna para quedar centrada en el área de mapa realmente visible.
- La instalación PWA sólo aparece cuando el navegador emite `beforeinstallprompt`.
- La búsqueda de lugares conserva sus componentes y proveedores actuales; seleccionar una sugerencia enfoca su resultado y la confirmación permanece anclada al marcador.
- El marcador final mantiene el banderín SVG de 18 × 18 px y los puntos intermedios mantienen núcleo visual de 7 × 7 px más borde fino.
- Los landmarks editoriales siguen visibles únicamente en vista `segments` mediante una sola `WebGLOverlayView`, con la colección curada y el handoff gradual a landmarks nativos de Google ya definidos.
- Los assets de landmarks siguen siendo locales y no reutilizan assets internos de Google Maps.
- Las rutas entre ciudades se representan únicamente mediante la línea punteada existente; no se dibujan flechas, chevrons ni otros indicadores negros de dirección sobre el trazo.
- La primera proyección de un itinerario que ya llega cargado puede encuadrarse una vez. Después de esa proyección, agregar, quitar o reordenar ciudades no ejecuta `panTo`, `setZoom` ni `fitBounds`: centro y zoom quedan exactamente en la posición elegida por el usuario.

## Rendimiento y arquitectura
- El header reutiliza cálculos existentes (`total`, `breakdown`, checklist y `tripSummary.startDate/endDate`) y no introduce solicitudes nuevas.
- El rango de fechas es una proyección local determinista de las fechas canónicas ya presentes en los trayectos; mostrarlo no añade campos persistidos, consultas ni llamadas a proveedores.
- El formulario de gastos reutiliza `segment.expenses`/`originDetails.expenses`; mantenerlo en el modal no añade writers, timers, colecciones, mutaciones o provider requests.
- Sólo se monta el formulario detallado del target activo; las otras filas permanecen compactas y no mantienen editores de gastos ocultos en el DOM.
- Restaurar el panel integrado es presentación únicamente: no recorta, reordena ni transforma `trip.segments`, no introduce paginación/virtualización y no cambia el estado de dominio.
- El formateo de moneda de la fila es local mediante `Intl.NumberFormat`; eliminar la fecha del resumen evita trabajo de presentación pero no modifica las fechas canónicas persistidas.
- La sanitización de importes, validación de fechas y formato siguen siendo funciones locales deterministas.
- La proyección enviada al mapa contiene únicamente los campos que afectan representación; editar fechas o costos no debe recrear rutas/marcadores si la proyección cartográfica no cambia.
- Los SVG de ruta se reconcilian sobre los mismos nodos existentes y reciben su nueva geometría sin vaciar primero la capa; agregar o reordenar un trayecto no introduce un frame intermedio sin trazos.
- Los `AdvancedMarkerElement` del itinerario se indexan por coordenada estable. Si una ciudad ya existe, se actualizan en el mismo marker su posición, título, z-index, color y número; sólo se crea un marker para una ciudad nueva y sólo se desmonta el de una ciudad que dejó de existir.
- El efecto de proyección no limpia trazos, landmarks ni marcadores en su cleanup normal. La siguiente proyección reconcilia el estado sobre los nodos existentes; el desmontaje completo ocurre únicamente al abandonar la vista o destruir el mapa.
- Storage v4, Firestore Rules, Functions, App Check, migraciones, providers y autosave conservan exactamente sus rutas actuales.
- Se mantiene un único marcador lógico por ciudad y una sola `WebGLOverlayView` para landmarks; el cambio de render no introduce persistencia ni requests adicionales.

## Configuración de Google Maps

- El `Map ID` debe usar rendering vectorial para que `WebGLOverlayView` comparta el contexto del basemap.
- El Cloud-based Map Style puede mantener `Landmarks → Illustrated`; los POI ilustrados de Google aparecen según zoom y disponibilidad.
- La capa Atlas no descarga, copia ni reutiliza assets internos de Google Maps.

## Validación requerida

- `npm run test:impact`
- `npm run test:contracts`
- `npm test`
- `npm run lint`
- `npm run build`

## Mis Rutas organizadas por día

- `Mis Rutas` se agrupa por ciudad destino y cada día inclusivo derivado de `startDate` / `endDate` del itinerario.
- Cada bloque diario muestra ciudad, país, día global del viaje y fecha, y reutiliza un único color por país de la paleta ya existente de Atlas.
- Cada bloque usa un nodo y rail vertical punteado; cada lugar guardado se representa mediante un punto dentro de esa secuencia.
- Cada lugar conserva acciones compactas para mover/reordenar, editar su nota y eliminarlo.
- El drag y las flechas de teclado reordenan únicamente dentro del mismo bloque ciudad+día; `Mover a…` es la operación explícita para reasignar entre días o ciudades.
- Al guardar con varios días disponibles se muestra un selector de ciudad+día; con un único día la asignación es directa. Sin al menos una ciudad destino con fechas válidas, el guardado de lugares se bloquea con feedback traducido.
- Los lugares históricos sin asignación válida permanecen visibles en `Por organizar`; no se eliminan ni se reinterpretan silenciosamente.
- Reducir/eliminar fechas o cambiar/eliminar una ciudad no puede dejar lugares asignados fuera del rango; primero deben moverse o eliminarse.
- Las conexiones entre lugares sólo se aceptan dentro del mismo bloque ciudad+día y se eliminan cuando una reasignación/reordenación las vuelve obsoletas.
- Storage v4 persiste `segmentId`, `dayOffset` y `note`; Firestore Rules mantiene compatibilidad con documentos v4 anteriores que todavía no contienen esos campos.
- Los lugares Google continúan excluyendo de persistencia sus datos transitorios de proveedor; la asignación diaria y la nota sí sobreviven al guardado/rehidratación.
- Este delta no rediseña header, gastos, notas, cámara del mapa, proveedores ni navegación fuera del alcance de `Mis Rutas` y el selector de día asociado.

## Ajuste solicitado: Mis Rutas flexible por ciudad

- Este apartado amplía y, donde haya conflicto, sustituye únicamente las reglas anteriores de `Mis Rutas`; el resto del contrato visual permanece intacto.
- Cada visita se presenta con una sola cabecera `Bandera · Ciudad, País`. Sus días se anidan debajo como `Día N · fecha`; la ciudad deja de repetirse en cada día.
- La cabecera de cada ciudad puede contraer o expandir todos sus días y lugares sin modificar el estado persistido del viaje.
- Cuando cambia el país entre visitas se muestra un divisor horizontal gris tenue; no se introduce una tarjeta de país ni otra capa de navegación.
- El rail punteado y todos los nodos de día/lugar comparten exactamente un mismo eje horizontal. El fondo/hover de una fila empieza a la derecha del carril, de forma que nunca cubre ni corta la línea punteada.
- El drag y `Mover a…` permiten reorganizar un lugar entre cualquier día válido del itinerario; no existe un bloqueo por país. Al cruzar de día se actualiza `segmentId + dayOffset` y se eliminan sólo las conexiones que ya no representan lugares consecutivos del mismo día.
- Guardar un resultado de búsqueda ya no abre el selector masivo ciudad+día. Atlas intenta primero una coincidencia exacta con una ciudad del itinerario y, en segundo lugar, una asociación geográfica cercana y compatible con el país; en ambos casos lo coloca en el Día 1 de esa visita.
- Si la asociación no es suficientemente segura, el lugar se guarda en `Por organizar` en vez de rechazarse o adivinar una ciudad. El usuario puede moverlo después a cualquier día válido.
- Las notas de lugar adoptan la misma semántica de las notas de trayecto: textarea controlado, actualización en cada `onChange`, contador de 500 caracteres, estado de persistencia/autosave y cierre sin un botón independiente de Guardar.
- El buscador de lugares de escritorio se centra en el área visible comprendida entre el borde derecho real de `--workspace-panel-width` y el borde derecho del workspace. Al colapsar el panel vuelve al centro del ancho completo; no se usan offsets fijos duplicados.
- No cambian el proveedor de búsqueda, el autocompletado, las reglas de cámara, los marcadores de ciudades, Storage v4, Firestore Rules, Functions ni la política de datos Google por este ajuste.

## Ajuste solicitado: shell compacto del buscador de lugares

- En escritorio el contenedor exterior del buscador conserva su centro geométrico en `.mappane`, pero deja de reservar columnas laterales artificiales y usa un ancho máximo de 550 px, limitado además por `calc(100% - 32px)`.
- La fila del buscador contiene únicamente dos tracks reales: `minmax(0, 1fr)` para el input y `auto` para la acción Buscar. No existe pseudo-elemento ni track fantasma para compensar el botón.
- El listado de sugerencias vive dentro de `.geo-search__input-wrap`, por lo que su borde izquierdo, borde derecho y ancho siguen exactamente al campo de búsqueda incluso cuando el ancho disponible cambia.
- Este ajuste no modifica el centrado respecto al mapa, el comportamiento móvil existente, proveedores, búsqueda/autocompletado, selección de resultados, cámara, persistencia ni Storage v4.

## Ajuste solicitado (12/11/2026): app sin cabecera, Configuración y círculos azules

- **App (≤720 px) sin cabecera.** El mapa sube hasta el borde superior (respeta `--safe-top`) y `--trip-header-height` vale solo la zona segura. La barra inferior gana una cuarta pestaña, **Configuración** (icono engrane), con Moneda e Idioma como listas de opciones (código en negrita, nombre, check azul en la elegida) sobre la hoja a pantalla completa.
- **Columna de círculos en la app** (derecha, 14 px; misma posición en Itinerario y Mis Rutas): Cuenta (`+70px`, blanco con foto o iniciales, menú hacia la izquierda) → ⋯ (`+120px`, azul) → **Resumen del viaje** (`+170px`, azul, icono info) → Capas en Mis Rutas (`+220px`, azul). El Resumen abre una tarjeta fija arriba (10 px de margen) con Fechas, Total del viaje con su desglose por categoría, Ciudades/países y Noches; mientras está abierta se ocultan los demás círculos.
- El buscador de Mis Rutas sube al lugar de la cabecera (`--safe-top + 10px`) con el mismo ancho (`left/right: 38px`).
- Los círculos se ocultan en Notas y Configuración, y mientras hay una nota o el formulario de costos abiertos.
- **Itinerario en la app:** la lista de ciudades ocupa todo el ancho (sin márgenes laterales del contenedor; 16 px de margen interno en cada fila y en Agregar ciudad) y la imagen pasa de 76 a 112 px de ancho (misma altura).
- **Mover ciudad desde su número** (web y app): el círculo del número sobre la imagen es el asa de arrastre (cursor grab); se quitaron los puntitos de arrastre.
- **Web:** ⋯, PDF, Compartir y Capas pasan al azul de Guardar (`--atlas-accent`, icono blanco); la Cuenta sigue blanca.
- **Mis Rutas:** el botón de nota usa el mismo icono que Itinerario (`IconMessageCircle`, trazo 1.8), en la cabecera de ciudad y en los lugares.

## Ajuste solicitado (12/11/2026, tras probar en iPhone)

- En la app instalada, la barra de estado es `black-translucent`: el mapa llega hasta el borde superior, también bajo la cámara frontal (texto de la barra en blanco).
- Los círculos del mapa que quedarían bajo la hoja desplegada se ocultan (`data-under-sheet`), así nunca quedan encima de la lista de ciudades o lugares.
- Cabecera de la hoja más delgada: asa de 20 px (barra de 32×4 px) y sin el hueco de 18 px sobre `Agregar ciudad`.
- Las notas generales (pestaña Notas) conservan saltos de línea al guardarse en Firestore.
- La app es fija arriba y, instalada en iPhone, toma la altura real de la pantalla (`--app-height`, `standaloneViewport.js`): con la barra translúcida, `100dvh` e `inset: 0` quedan cortos por la zona segura superior y dejaban un hueco gris bajo la barra inferior.
- La hoja empieza abajo y solo asoma el asa (32 px); un toque la sube a media altura. Máximo espacio para el mapa.
- Barra de pestañas pegada abajo: del margen del indicador de inicio quedan 28 px (`safe-bottom − 6px`; con 8 px se activaba Siri al tocar las pestañas) y los botones miden 48 px.

## Ajuste solicitado (12/11/2026): nota de ciudad una sola vez en Mis Rutas

- La nota del Itinerario es de la estancia (ciudad), no del día. En `Mis Rutas` su botón vive en la cabecera de cada ciudad (bandera · ciudad · N días), alineado a la derecha, y ya no en la fila de cada día abierto. Así no se repite en todos los días de la misma ciudad ni muestra la nota de la ciudad de salida en un día de traslado.
- Abre la misma superficie `.segnote` de la nota del Itinerario; los datos no cambian.

## Ajuste solicitado: paridad visual de notas en Mis Rutas

- La nota de un lugar guardado conserva la misma semántica existente de edición/autosave, pero su superficie visual usa exactamente la geometría canónica de `.segnote`: 300 px de ancho en escritorio, radio de 12 px, fondo blanco y sombra `0 6px 24px rgba(0, 0, 0, 0.16)`.
- Cabecera, título, cierre, textarea, estado de persistencia y contador continúan usando las mismas clases `segnote__*` que origen y trayectos; no se introduce una segunda tipografía, espaciado ni formato de footer.
- El scrim de la nota de lugar sólo captura el clic exterior y permanece transparente, igual que la capa de descarte de las notas de trayecto; el diálogo de confirmación para eliminar un lugar conserva su scrim oscuro existente.
- El posicionamiento contextual de la nota de `Mis Rutas` puede permanecer centrado respecto al viewport; la solicitud de paridad afecta diseño, forma y formato de la superficie, no su anclaje.
- Este ajuste no modifica contenido de notas, límite de 500 caracteres, callbacks, autosave, Storage v4, Firestore Rules, rutas, proveedores, cámara ni costos externos.

## Ajuste solicitado: exportación PDF del Itinerario

- En escritorio, mientras `Itinerario` está activo, se añade un tercer botón circular azul debajo de Guardar y del menú de tres puntos. Reutiliza diámetro de 38 px, color `#18a9ca`, iconografía blanca, sombra y ritmo vertical de 8 px de esos controles del mapa.
- El control de exportación no se muestra en `Mis Rutas` ni en móvil durante esta primera versión; no añade estado persistido ni una opción inactiva de “próximamente”.
- La exportación reutiliza el mapa vivo de Itinerario: países coloreados, ruta punteada, marcadores numerados y encuadre pertenecen al render actual de Atlas. No se construye un mapa paralelo ni se sustituyen proveedores.
- Durante la preparación del PDF se ocultan temporalmente header, panel editor y controles interactivos y se redimensiona el mapa a una superficie A4 horizontal estable. Al cerrar el diálogo de impresión, el layout normal se restaura.
- La primera página contiene nombre del viaje, rango global de fechas, total del viaje, número de ciudades y países, noches, mapa y una leyenda compacta que conserva la misma numeración de los trayectos.
- Las páginas posteriores contienen la nota del origen y una tarjeta por cada parada en orden cronológico. Las ciudades repetidas permanecen como visitas independientes; los saltos de línea de las notas se conservan y una visita sin nota se representa de forma explícita sin eliminarla.
- Los valores de resumen provienen de `tripSummary(trip)` y `tripTotal(trip)`; las notas provienen exclusivamente de `originDetails.note` y `segment.note`. No se duplican cálculos de dominio ni se añade persistencia.
- Esta V1 usa el diálogo nativo de impresión/Guardar como PDF del navegador. No añade dependencias PDF, Functions, Storage v4, Firestore Rules ni solicitudes externas adicionales.

## Ajuste solicitado: cards compactas del Itinerario

- La vista predeterminada del panel integrado usa una sola card por fila y cada card aprovecha el ancho disponible del panel; el usuario puede cambiar explícitamente a una cuadrícula de dos cards por fila mediante el control de vista del propio panel.
- `Agregar ciudad` permanece siempre arriba de las cards. Al pulsarlo se abre el `CityAutocomplete` existente; no se crea un trayecto/card vacío al abrir el control. La nueva card aparece únicamente después de que el usuario selecciona una ciudad válida. Si existe el segmento placeholder inicial completamente vacío se reutiliza; en otro caso se agrega un nuevo segmento inicializado con esa ciudad.
- No se agrega dentro del panel un segundo bloque con título `Itinerario`, contador de ciudades o rango de fechas: esa información permanece únicamente donde ya existe en la interfaz global.
- Cada card conserva número de secuencia, ciudad, fecha/rango y costo, además de los mismos handlers para Nota, Detalles/conceptos y Eliminar.
- `Ciudad origen` se presenta como una card de primera clase dentro de la misma retícula; en vista de una columna ocupa el ancho disponible y en cuadrícula participa como una card más. Conserva su semántica de origen, su nota, detalles, costo y acción de limpiar ciudad.
- El visual de cada card es un SVG local y determinista. Para ciudades conocidas usa siluetas/arquitectura representativa de la ciudad (por ejemplo París, Ámsterdam, Brujas, Gante, Bruselas, Colonia, Berlín, Múnich, Núremberg, Bamberg, Rothenburg, Londres, Madrid y otras); las ciudades no reconocidas usan un fallback urbano genérico. No se descargan fotos ni se consulta un proveedor de imágenes.
- En la cuadrícula de dos columnas se reducen de forma específica la altura del visual, tipografía y cajas de acciones, manteniendo tracks reservados para fecha/costo/acciones para impedir solapamientos o saltos de geometría.
- En escritorio con `hover: hover` y `pointer: fine`, Nota, Detalles/conceptos y Eliminar permanecen visualmente ocultos hasta que la card recibe hover o `focus-within`; sus columnas siguen reservadas para que la card no cambie de geometría al aparecer los controles. La misma regla aplica a la card de origen.
- En dispositivos táctiles los tres controles permanecen visibles para no hacer depender una acción crítica de un estado hover inexistente.
- La selección de una ciudad al agregar sólo amplía el contrato existente de `appendSegment/addSegment` con un payload inicial `destination`; no añade un modelo paralelo, un writer nuevo ni una ruta nueva de persistencia.
- La card usa flujo normal para `visual → ciudad → footer`; `ItineraryCardLayoutFix.css` se carga después de las hojas legacy y fuerza altura natural en destino y origen, evitando que las geometrías históricas de 40/52 px provoquen texto duplicado, superposición entre cards o elementos montados. En la cuadrícula el footer separa métricas y acciones en filas distintas para proteger nombres largos, fechas y costos.
- El cambio no introduce fotografías, provider requests adicionales, campos persistidos nuevos, cambios de Storage v4, Firestore Rules, autosave, mapa ni modelo de dominio fuera de esa inicialización atómica del segmento.

## Ajuste solicitado: refinamiento tipográfico y cuadrícula predeterminada de cards

- Este apartado sustituye únicamente las reglas conflictivas del apartado anterior de cards compactas; el resto del contrato permanece vigente.
- La vista predeterminada pasa a ser la cuadrícula de dos cards por fila. El usuario conserva el control para cambiar a lista de una card por fila.
- El nombre de ciudad aumenta 2 px respecto a cada layout anterior: 15 px en lista y 14 px en cuadrícula.
- La fecha aumenta 2 px: 13 px en lista y 12 px en cuadrícula. El rango se presenta completo, con mes largo y en una sola línea, por ejemplo `24 Noviembre - 29 Noviembre`.
- La cantidad aumenta 2 px: 14 px en lista y 13 px en cuadrícula.
- En cuadrícula, fecha y cantidad usan filas separadas dentro del bloque de métricas para que meses largos e importes no se monten ni compitan por ancho.
- Nota, Detalles/conceptos y Eliminar permanecen siempre visibles y clicables en escritorio y táctil; ya no dependen de hover o `focus-within` para aparecer.
- Origen usa el mismo tratamiento tipográfico y formato de fecha completa, sin cambiar su semántica ni persistencia.
- Estos ajustes son exclusivamente de presentación y no modifican dominio, numeración canónica, mapa, autosave, Storage v4, Firestore Rules ni proveedores.

## Ajuste solicitado: lista única compacta con miniaturas de ciudad

- Este apartado sustituye únicamente las reglas conflictivas de los dos apartados anteriores de cards; el resto del contrato visual permanece vigente.
- El Itinerario usa una sola lista de una ciudad por fila. El selector `lista/cuadrícula` deja de mostrarse y no existe una proyección visual de dos columnas.
- `Agregar ciudad` permanece arriba de la lista y conserva exactamente su flujo actual: abrir el buscador no crea un trayecto; la nueva fila aparece únicamente después de seleccionar una ciudad válida.
- Cada fila usa una miniatura de 72 × 72 px con esquinas redondeadas a la izquierda. Sobre esa miniatura se conservan el número canónico de destino o la etiqueta `Origen`; el drag existente de destinos continúa sobre el visual y no cambia su callback ni su semántica.
- Las miniaturas reutilizan la infraestructura existente de Google Places: `googlePlaceSearch` resuelve un landmark cercano a la ciudad y `googlePlacePhoto` obtiene su foto. La carga es diferida por `IntersectionObserver`, se cachea en memoria y usa la iconografía oficial de Tabler ya existente como fallback si Google no devuelve foto. No se añade un proveedor nuevo, una API key nueva ni un campo persistido.
- A la derecha de la miniatura, la bandera y el nombre de ciudad comparten la primera fila. El nombre permanece en negrita y puede ocupar hasta dos líneas sin solaparse con costo ni acciones.
- Debajo del nombre se muestra la fecha/rango completo en gris, peso normal y una sola línea, por ejemplo `3 Noviembre - 5 Noviembre`; no se altera el dato canónico ni su validación.
- El costo ocupa el extremo derecho de la misma fila visual que el nombre de ciudad. Nota, Detalles/conceptos y Eliminar permanecen siempre visibles y se centran debajo del costo dentro del mismo track derecho.
- Las filas se separan mediante una línea gris tenue; se retiran para esta vista la caja grande, sombra y visual panorámico de las cards anteriores. La lista mantiene el scrollbar y el ancho actual del panel integrado.
- Este ajuste no modifica reordenamiento, numeración del mapa, notas, detalles, gastos, autosave, Storage v4, Firestore Rules, cámara ni modelo de dominio.

## Ajuste solicitado: pulido de fila compacta del Itinerario

- Este apartado sustituye únicamente las reglas conflictivas del apartado anterior de lista compacta; el resto del contrato permanece vigente.
- La miniatura de ciudad pasa a 88 × 88 px en escritorio, con `aspect-ratio: 1 / 1`, `object-fit: cover` y esquinas redondeadas. La ampliación toma ancho del bloque central de ciudad sin modificar el ancho global del panel ni la lógica del autocompletado.
- La leyenda visual `Google Maps` deja de superponerse a la fotografía. La obtención de imagen, caché, fallback y proveedor permanecen intactos.
- Bandera y nombre de ciudad siguen formando el bloque principal; el nombre conserva negrita y hasta dos líneas. La fecha vive inmediatamente debajo dentro del mismo bloque de identidad, sin separación vertical artificial, en gris, `font-style: normal` y `font-weight: 400`.
- Costo y acciones se agrupan en un track derecho de 88 px. El costo permanece alineado a la derecha; Nota, Conceptos/Detalles y Eliminar se alinean también a la derecha y usan botones de 24 px con 1 px de separación.
- Nota usa `IconMessageCircle`, Conceptos/Detalles usa `IconReceipt` y Eliminar usa `IconTrash`, todos de la librería Tabler ya instalada. El comportamiento, `aria-label`, tooltips y callbacks existentes no cambian.
- El número canónico, la etiqueta `Origen`, el drag para reordenar, `Agregar ciudad`, autosave, mapa, gastos, Storage v4, Firestore Rules y proveedores permanecen sin cambios funcionales.

## Ajuste solicitado: rediseño de Mis Rutas y su mapa (variante D)

- Este apartado sustituye, donde haya conflicto, las reglas anteriores de `Mis Rutas` (organización por día, flexible por ciudad y paridad de notas en su anclaje). Header, Itinerario, Notas, gastos y exportación PDF no cambian.
- Referencia visual aprobada por el product owner: lienzo "Atlas · Rediseño Mis rutas", variante D integrada.
- El panel es una lista de días agrupada por la ciudad en la que termina cada día (`Bandera · Ciudad · N días`). Un día de traslado queda en la ciudad de llegada y se titula `Día N · traslado` con `Origen → Destino`.
- Solo un día está abierto a la vez. La fila cerrada muestra punto de país, `Día N`, fecha larga y resumen (`N lugares · km · tiempo` o `Sin lugares`). La fila abierta usa fondo `#f1f8f7`, resumen en `#2a7d73`, botón de nota del día y chevron.
- El día abierto inicial es hoy si cae en el viaje; si no, el primero con lugares. La lista y el mapa comparten el día abierto y el lugar seleccionado.
- `Por organizar` es una píldora coral arriba (`#fbe8e3` / `#a3422e`) que abre sus lugares; no se eliminan ni se reasignan solos.
- Cada parada usa un número de 28 px en el color de su país (mismo número en el mapa), nombre 14 px / 600 y subtítulo `categoría · ciudad` 12 px. No hay miniatura de Street View ni foto. Arrastrar, nota y eliminar aparecen al pasar el cursor, al enfocar o al seleccionar (siempre visibles en pantallas táctiles).
- Entre dos paradas del mismo día hay un único tramo: muestra el modo elegido con icono, duración y distancia (en transporte, distintivos de línea y hora de salida) o `Elegir cómo llegar · km`. Al tocarlo se despliega una lista (`listbox`) con A pie, Transporte público, Coche y Bicicleta con sus tiempos estimados y `Sin ruta`. Las estimaciones solo se piden al desplegar.
- El riel vertical del tramo usa el mismo trazo que el mapa: punteado gris pizarra a pie, color de la línea en transporte, marina continuo en coche, rayas en bici y rayas tenues sin elegir.
- En un día de traslado, la tarjeta `Traslado a <ciudad>` se coloca entre las paradas de la ciudad de salida y las de llegada, con distancia, aviso de vuelo (> 900 km), transporte público desplegable y coche.
- El mapa de Mis Rutas pinta solo el día abierto: marcadores numerados en el color del país (el seleccionado crece con halo), lugares de otros días como puntos grises pequeños, trazos con borde blanco y distintivo de línea sobre el transporte, y recta tenue entre paradas sin modo elegido. Al abrir un día el mapa encuadra sus lugares una vez; después la cámara es del usuario.
- Los mapas de Itinerario y Mis Rutas usan el mismo zoom +/− nativo de Google en `RIGHT_BOTTOM` (mismo tamaño, estilo y posición) en web; en la app (≤720 px) no hay botones + y −, el zoom es con los dedos. En Mis Rutas, el botón `Capas` es un círculo blanco de 40 px con icono que sigue la columna de círculos (Cuenta, Guardar, ⋯) en `+164px` bajo la cabecera (en la app, `+122px`), a `right: 14px`, con `Líneas de transporte` y `Lugares de otros días` en un menú que se abre a su izquierda. Abajo a la izquierda, una leyenda con el día y los tipos de trazo incluye `Powered by Google` cuando hay rutas de Google.
- El viaje persiste únicamente el modo elegido de cada tramo; la geometría, los tramos de transporte y los tiempos de Google se recalculan en la sesión (`liveRouteStore`) sin disparar autosave.

### Pulido posterior solicitado (variante D)

- Las filas de día no llevan punto de color. La cabecera de ciudad es la referencia visual: bandera de 24 × 16 px, nombre de 15 px / 600 y número de días en gris.
- El título de cada día es solo `Día N`. La línea de fecha agrega la ciudad (`fecha · Ciudad`) o el trayecto en un día de traslado (`fecha · Origen → Destino`). La palabra «traslado» no aparece.
- El traslado entre ciudades no es una tarjeta: es una línea más del día con riel discontinuo oscuro, `Traslado a <ciudad> · km` (solo la distancia) y píldoras de transporte público (desplegable) y coche.
- El botón de nota del día es solo el icono, sin recuadro ni fondo.
- No hay enlace «Agregar lugar a este día»: los lugares se agregan desde el buscador y se guardan en la ciudad que les corresponde (en el día abierto si es de esa ciudad; si no, en el primer día de la estancia).
- Los distintivos de línea muestran el logo de la línea u operador cuando Google lo proporciona (16 px, sobre blanco en el mapa) junto al nombre corto en el color y color de texto oficiales; sin logo, solo la píldora de color.
- Las filas de día cerradas solo llevan título, línea de fecha y flecha; no muestran «Sin lugares» ni el número de lugares. El día abierto resume solo la distancia y el tiempo de sus rutas.
- El detalle de transporte público es un itinerario vertical: hora local de la estación (24 h) a la izquierda, nodo circular y nombre de la estación; cada tramo es un riel de 4 px en el color de la línea con su distintivo, tipo de vehículo, duración y «Hacia … · N paradas»; los transbordos van con riel punteado gris («Transbordo» o «Transbordo a pie» · espera). Una estación de transbordo no se repite.
- Dos lugares consecutivos sin modo elegido se unen en el mapa con un arco suave (curva cuadrática) de guiones cortos en tinta `#0b1f2c` al 85 %, no con una recta gris.
- Cada fila de día es un solo renglón: `Día N · miércoles, 5 de diciembre`, sin la ciudad (la dice la cabecera del grupo). Tamaños sin cambio respecto al diseño anterior: «Día N» 13.5 px / 600 y la fecha 12 px / 500 en gris `#667085`.
- El mapa de Mis rutas no lleva barra de leyenda de tipos de transporte. «Capas» va en la columna de círculos, debajo de ⋯. En móvil el buscador de lugares va centrado (`left/right: 38px`) y los círculos quedan debajo de él.
- Itinerario: cuando no hay foto, la miniatura de cada ciudad lleva un icono propio de Atlas (lienzo 48 × 48, formas planas rellenas en tres tonos del color de la parada: color, oscurecido 62 % hacia `#0b1f2c` y aclarado 42 % hacia blanco, más blanco para ventanas y olas, sobre el color de la parada al 13 %). Orden de elección: 1) el **monumento** de la ciudad si está dibujado (`cityEmblemIcons.js`: Torre Eiffel, Puerta de Brandeburgo, casas de canal de Ámsterdam, Belfort de Brujas, Gravensteen de Gante, catedral de Colonia, torre del reloj de Londres, Coliseo, rascacielos art déco de Nueva York, Ángel de la Independencia, Sagrada Familia, Frauenkirche, torre del puente de Praga, noria de Viena, góndola de Venecia, ópera de Sídney, Cristo del Corcovado, Partenón, Burj Khalifa, Golden Gate); 2) un icono **genérico de su tipo o región** (`cityTypeIcons.js`: ciudad, casco antiguo, metrópoli, canales y ríos, costa, montaña, lago, trópico, desierto, campo y viñedos, invierno, puerto, pueblo de entramado bávaro/alsaciano, pueblo blanco mediterráneo, pueblo colonial, pagoda de Asia oriental y medina), por nombre o por país; 3) «ciudad». Todos los iconos se dibujaron desde cero para Atlas; no se reutilizan iconos de librerías. El número de parada es un círculo blanco de 20 px con el número en el color de la parada. El monto de la tarjeta usa interlineado 1.5 sin recorte para que el «$» y la coma no se corten.

## Ajuste solicitado: compartir la ruta de cada día en Mis Rutas

- La cabecera del día abierto añade un botón icon-only `IconShare` de 15 px entre la nota del día y el chevron, con la misma caja de 32 px de `.mr__icon-btn`. Solo aparece si el día tiene lugares. No abre menú: un toque crea el link corto y lo comparte por la hoja nativa del sistema (o lo copia y muestra «Link copiado.» en una etiqueta oscura bajo el botón). Mientras se crea, el icono gira.
- El link corto es `/share/dia/<id>`, igual que el del itinerario (`/share/<id>`): una copia pública y mínima del día en `dayShares` (título, ciudad, lugares numerados con color, dirección y categoría, modo/distancia/tiempo/trazo de cada tramo y enlaces de Google Maps). No incluye notas, gastos ni el resto del viaje. Lectura pública solo por `get`.
- La vista `/share/dia/<id>` reutiliza el marco de la vista compartida del itinerario (fondo `#f4f7f6`, tarjetas blancas). Su cabecera es compacta (16 px de radio). En una fila: logo de Atlas de 22 px sobre el rojo de marca `#c9224d`, «Atlas» en 14 px / 800, y separado por una línea fina, `Día N · fecha` en 13.5 px / 600. Debajo, cada ciudad con su bandera (18 × 12 px) y mayúscula inicial, más `N lugares` en gris. No lleva «Vista compartida · solo lectura» ni km o tiempo. Siguen el mapa interactivo y la lista de lugares; los botones marina «Abrir ruta en Google Maps» van al final. El mapa muestra las paradas numeradas en negro (igual que en Mis rutas), cada línea de transporte en su color oficial con borde blanco (a pie, punteado) y la capa de transporte público de Google cuando hay tramos en transporte; se mueve con un dedo. Entre dos lugares sin ruta elegida solo queda el riel; en transporte público se muestran el distintivo de cada línea, el vehículo, las paradas y `Estación → Estación`.
- Desde el 12/11/2026 el bloque de marca (logo, «Atlas», día, ciudades con bandera y `N lugares`) va al final de la página como pie, después de los botones de Google Maps. En móvil (≤720 px) el mapa es lo primero y ocupa todo el ancho y la altura de la pantalla menos 88 px, sin tarjeta, borde ni radio; esa franja deja ver que abajo sigue la lista y permite desplazarse, porque el mapa se mueve con un dedo.
- El link de un día es estable: el mismo viaje y fecha dan siempre el mismo link (id derivado de usuario, viaje y fecha). Mientras el día está abierto en Mis rutas, sus cambios se publican en la copia pública a los 1.5 s, y la vista pública los recibe en vivo (`onSnapshot`).
- En `Mis Rutas`, los nombres de ciudades y lugares se muestran con mayúscula inicial (solo en pantalla; el dato guardado no cambia).
- En `Mis Rutas` (web y app), los números de parada van en negro `#1f2328` (`STOP_NUMBER_COLOR`) en la lista, en los marcadores del mapa y en la vista compartida, para no competir con los colores de las líneas de transporte. Los lugares sin día conservan el gris de «sin número». El círculo del número es el asa para reordenar: se arrastra desde él y un toque abre «Mover a…». Ya no hay icono de puntitos.
- En el mapa de Mis Rutas (web y app) cada parada del día lleva bajo su número una cápsula negra `#1f2328` con su nombre en blanco (11 px / 400, 20 px de alto con el texto centrado, máx. 150 px con puntos suspensivos). Al terminar cada movimiento o zoom se ocultan las cápsulas que se empalman con otra o con un número; tiene prioridad el lugar seleccionado y luego el orden del día. Los lugares de otros días no llevan cápsula. La vista compartida `/share/dia/<id>` usa los mismos marcadores (número negro con cápsula de nombre y el mismo criterio para ocultar las que se empalman).
- La nota de un lugar de Mis Rutas aparece en el mismo sitio y con la misma superficie que la nota del itinerario: arriba a la izquierda del mapa bajo la cabecera en escritorio, y como hoja fija bajo la cabecera en la app (antes quedaba centrada).
- Las opciones del autocompletado de ciudades no tienen fondo (solo el coral suave al pasar o seleccionar) y su texto «Ciudad, País» va alineado a la izquierda en una línea, junto a la bandera.
- `Agregar ciudad` en Itinerario solo se eleva (z-index 40) mientras su buscador está abierto; cerrado ya no queda por encima de la nota ni de los costos de una ciudad. En móvil, el mapa con la nota abierta sube a z-index 50.

## Ajuste solicitado: versión móvil instalable en iPhone (PWA)

- Solo aplica por debajo de 721 px (`src/app/MobileAppShell.css`, importado al final de `main.jsx`). Escritorio no cambia, salvo la sección `Cuenta` del menú ⋮.
- Instalación con «Añadir a pantalla de inicio»: `public/manifest.webmanifest` (`display: standalone`, `start_url: /`), `apple-touch-icon` de 180 px en `public/pwa/` con el mismo símbolo de `atlas-icon.svg` sobre el rojo de marca `#c9224d`, `apple-mobile-web-app-status-bar-style: default` y `theme-color` blanco a juego con la cabecera. El viewport fija `maximum-scale=1` para que iOS no haga zoom al enfocar campos.
- La altura raíz usa `100dvh` y la cabecera y la barra inferior suman `env(safe-area-inset-top/bottom)`.
- Cabecera móvil de una fila (56 px + zona segura): avatar de la cuenta, métricas en una tira desplazable horizontal sin recortes (sin máscara de fundido, para no recortar el desglose del total, que es fijo bajo la cabecera). El botón ⋯ vive sobre el mapa, arriba a la derecha. La navegación Itinerario / Mis Rutas / Notas no aparece en la cabecera móvil.
- Barra inferior de tres pestañas tipo app (icono de 22 px sobre etiqueta de 11 px / 600): Itinerario, Mis Rutas y Notas. La activa usa el coral existente, sin línea superior. La insignia del checklist de Notas se conserva en la pestaña. No hay pestaña Mapa (propuesta B aprobada, canvas «Atlas móvil · mapa en cada sección»).
- Itinerario y Mis Rutas muestran su propio mapa de fondo (Itinerario: tramos de colores; Mis Rutas: el día abierto) y la lista va en una hoja blanca con esquinas superiores de 18 px, sombra superior suave y asa gris de 36 × 5 px. La hoja tiene tres alturas: abajo (112 px), media (50 % del espacio, la inicial) y arriba (deja 120 px de mapa). En táctil se arrastra desde el asa (30 px de alto) o desde cualquier punto de la lista: hacia arriba crece mientras no esté arriba, y hacia abajo encoge cuando la lista está en su inicio. La dirección se decide tras 6 px y basta un desplazamiento de 24 px para cambiar de altura; un toque en el asa alterna entre media y arriba. Campos de texto y asas de reordenar no arrastran la hoja. El mapa se redimensiona a la zona visible sobre la hoja al soltar.
- Notas usa la hoja a altura completa, sin asa ni mapa.
- La hoja no usa `transform` ni `z-index` propio, para que el menú ⋮ (fijo, dentro del editor) siga sobre la cabecera. Nota, datos del trayecto y avisos viven en el panel del mapa; mientras están abiertos el mapa sube por encima de la hoja (`:has`, z-index 50) y se muestran como hoja fija bajo la cabecera, con márgenes de 10 px.
- El menú ⋮ empieza con `Cuenta`: `Continuar con Google` sin sesión; con sesión muestra el correo, `Importar viajes locales` y `Cerrar sesión`.

## Estaciones sobre las rutas de transporte (12/11/2026)

- En Mis Rutas, cada tramo de transporte público marca sus estaciones como círculos blancos con borde del color de la línea dibujados sobre la propia línea (símbolos de la polilínea, mismo tamaño para subida, intermedias y bajada). No llevan etiqueta para no saturar el mapa.
- Subida y bajada vienen de Google con la ruta; las intermedias se piden después de dibujarla a la función `googleTransitStops` (Google Places, estaciones del tipo de la línea junto al trazo) y se guardan en el dispositivo. Si falla, solo se marcan los extremos.

## Ajuste solicitado (13/11/2026): Mis Rutas con días en cuadros

- Sustituye, donde haya conflicto, la lista de días agrupada por ciudad (variante D) y la regla de la nota de ciudad en la cabecera del grupo. Mapa, trayectos, Capas, Itinerario y gastos no cambian.
- Arriba, una barra horizontal de cuadros de día (56 × 56 px, radio 16 px, fondo `#f4f5f7`) con día de la semana corto y número; sin etiquetas de ciudad ni separadores entre días. Punto azul `#19a5d0` si el día tiene lugares. El día elegido es oscuro (`#1f2933`, texto blanco). Siempre hay un día a la vista; solo «Por organizar» lo oculta.
- Bajo la barra, la cabecera del día: bandera y ciudad en grande (20 px, bold) y debajo «**Día N** · X lugares · Y km». A la derecha, Compartir y la nota de la ciudad (lápiz `IconEdit`) en círculos de 40 px. En un día de traslado se muestran ambas ciudades y la nota es la de llegada.
- Cada lugar es una tarjeta con los gestos de la lista de ciudades: tocar la ubica en el mapa, mantener presionado la levanta (animación) para moverla, deslizar a la izquierda muestra Eliminar. Sin X. En web se arrastra con el mouse y el bote aparece al pasar el mouse. Soltar sobre un cuadro de la barra la manda a ese día.

## Ajuste solicitado (13/11/2026, tarde): Mis Rutas, días largos y varias ciudades

- Sustituye, donde haya conflicto, el apartado anterior. Las fuentes vuelven a su tamaño previo: ciudad 15 px/600, «Día N · X lugares · Y km» 12.5 px, lugares 14/12 px.
- Cuadros de día: 50 px (radio 14) en móvil, en una fila horizontal. En web (>720 px) van en filas de 5 de 44 px y se quita la cabecera «Tu viaje · N días» (solo queda si hay lugares por organizar).
- Bajo los cuadros: «Día N · X lugares · Y km» con Compartir a la derecha. Luego las ciudades del día una debajo de otra (bandera + nombre, nota de esa ciudad a la derecha), cada una con sus lugares, y entre ciudad y ciudad el traslado.
- Nota y Compartir son solo icono, sin círculo de fondo. Los nombres de lugares y ciudades se parten en líneas; no se cortan con «…».
- Ningún bloque del panel se encoge: en días largos todo se desplaza y nada se encima sobre los cuadros.

## Ajuste solicitado (13/11/2026, noche): Mis Rutas en web vuelve a la lista por ciudad

- En web (>720 px), Mis Rutas vuelve a la variante D anterior a los días en cuadros (`TripPlacesDayFirstPanelClassic.jsx`): días agrupados por ciudad, un día abierto a la vez, con nota de ciudad (lápiz) en la cabecera del grupo.
- Los días en cuadros, la lista vertical de ciudades y las tarjetas con gestos quedan solo en móvil (≤720 px, `TripPlacesDayFirstPanel.jsx`).
- Móvil (13/11/2026): los lugares vuelven al estilo sin marco (círculo numerado, nombre y ciudad, trayecto con línea de color entre ellos); los gestos se conservan. Los lugares ya no tienen nota (solo las ciudades). Se quita «Tu viaje · N días» también en móvil; la franja solo aparece si hay lugares por organizar.

## Ajuste solicitado (30/11/2026): Atlas sin internet y «Mi ubicación»

- Con internet el mapa sigue siendo Google. Sin internet (evento `offline`, `navigator.onLine === false`, Google que falla o no carga en 15 s) `RouteMap` monta `OfflineRouteMap` (MapLibre, carga aparte) sobre teselas OpenFreeMap/OpenStreetMap guardadas en el teléfono. Dibuja lo mismo: ciudades numeradas con trazo punteado negro de 1 px (4/6) en Itinerario; paradas numeradas con cápsulas, rutas por modo (a pie puntos, transporte color de línea con borde blanco y estaciones, auto continuo, bici rayas), arcos pendientes y distintivos de línea en Mis rutas. Al volver la red (2.5 s estable) regresa Google.
- Estilo del mapa sin conexión (`atlasOfflineStyle.js`): claro y sobrio (tierra `#f4f3ef`, agua `#c9e4ef`, parques `#e1ecd9`, calles blancas), Noto Sans; los colores fuertes quedan para rutas y números. Atribución compacta («i»).
- Configuración (app) gana el grupo **Mapa sin conexión**: una fila por ciudad del viaje (nombre, estado y número de lugares) con un círculo de 40 px azul para descargar (gris con flechas para volver a descargar). Cada descarga la inicia la persona y respeta los límites de OpenFreeMap (≤3000 teselas, ≤50 MB, 4 peticiones a la vez).
- Nuevo círculo **Mi ubicación** (40 px, blanco, icono de mira; azul cuando está activo), en ambos mapas. App: siguiente lugar de la columna, `safe-top + 220px` en Itinerario y `+270px` en Mis rutas (bajo Capas); se oculta con las mismas reglas que los demás círculos (`data-under-sheet`, notas, resumen). Web: abajo a la derecha, sobre los controles de zoom. Punto azul `#1a73e8` de 18 px con borde blanco, halo de precisión y cono de orientación (brújula; en iPhone se pide permiso en el primer toque).
