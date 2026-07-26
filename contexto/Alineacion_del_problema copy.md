# Alineación del problema — Reto Hotelería

Este documento mantiene una comprensión compartida del reto antes de decidir qué construir. La solución debe reducir errores al capturar información operativa y entregar datos confiables al ERP existente; no debe reemplazarlo.

## Propuesta de valor

> **Una capa de captura inteligente que transforma conteos manuales en datos confiables para el ERP.**

No reemplazamos el ERP ni construimos otro sistema de inventario. Mejoramos el punto donde hoy se originan los errores: la captura de información en bodega. La interfaz guía al operario, valida anomalías antes de guardar y entrega registros trazables y revisados.

## Problema central

El problema principal es una transferencia manual de información: una persona captura o cuenta ingredientes y otra debe transcribirlos al sistema. Cada transferencia introduce riesgo: cantidades mal digitadas (`9` → `90`), unidades confundidas (`g` vs. `kg`) o productos incorrectos.

El ERP ya resuelve recetas, inventario, bodegas y costos. La oportunidad es mejorar **cómo entra** la información al sistema, eliminando el papel y la transcripción posterior.

> La bodega es el contexto del inventario físico —el reto sí dice que se cuenta “bodega por bodega, producto por producto”—, pero no es el problema que se resuelve ni debe dominar el inicio de la experiencia. El objeto de captura es el ingrediente/producto, con su cantidad y unidad.

## Resultado que buscamos

Una **web táctil de captura guiada**, tan simple que pueda usarse sin capacitación extensa. Está pensada para bodega: ruido, interrupciones, operación de pie y personas con guantes.

Antes de registrar un dato, la experiencia debe:

1. presentar un paso y una decisión por pantalla;
2. identificar producto, cantidad y unidad sin ambigüedad;
3. priorizar tarjetas visuales, imágenes, texto breve y botones grandes sobre escritura o conversación libre;
4. validar el dato contra catálogo, recetas e histórico;
5. pedir confirmación cuando detecte una anomalía;
6. producir información limpia y trazable para el ERP.

> La voz puede complementar la captura, pero no es el camino crítico: el ruido de bodega hace que una interfaz conversacional sea poco confiable como mecanismo principal.

## Flujo principal de captura

El usuario registra directamente lo que contó. El sistema guía la captura y valida cada dato antes de guardarlo; no existe una etapa posterior de transcripción manual.

```text
Producto → cantidad → unidad → validación → confirmación
```

| Paso | Usuario | Sistema |
|---|---|---|
| 1. Producto | Selecciona el ingrediente mediante tarjetas visuales o búsqueda asistida | Restringe la selección al catálogo válido |
| 2. Cantidad | Ingresa lo contado mediante un teclado numérico grande | Mantiene el valor visible y evita digitación libre ambigua |
| 3. Unidad | Elige una unidad permitida para ese producto | Impide combinaciones inválidas, como gramos donde corresponde kilo |
| 4. Validación | Revisa la alerta si aparece | Compara con catálogo, histórico o receta y detecta valores anómalos |
| 5. Confirmación | Confirma o corrige el registro | Guarda un dato limpio y trazable, listo para el ERP |

**Regla de diseño:** la captura comienza por el producto, no por una estructura administrativa como la bodega. La bodega puede ser un contexto ya asignado a la sesión cuando aplique.

## Velocidad y memoria muscular

El flujo repetido debe enseñar al operario cómo registrar sin volver a pensar en la interfaz: **producto → cantidad → unidad → validación → confirmación → siguiente producto**. Mantener siempre el mismo orden, posición de acciones y retroalimentación reduce el tiempo por conteo y la carga cognitiva.

La alerta es parte de ese aprendizaje: aparece solo cuando el dato se sale del patrón esperado y señala exactamente qué revisar. Así, la operación habitual se vuelve rápida, mientras que la excepción recibe atención adicional antes de llegar al ERP.

## Principios de interacción

| Restricción de bodega | Decisión de diseño |
|---|---|
| Ruido y conversaciones simultáneas | Flujo visual y táctil; no depender de voz ni de conversación libre |
| Guantes y movilidad | Botones grandes, separación amplia y pocos toques por tarea |
| Atención fragmentada | Una decisión por pantalla y estado del flujo siempre visible |
| Catálogo amplio | Tarjetas con imagen, nombre y unidad permitida |
| Riesgo de digitación | Teclado numérico controlado y confirmación visual antes de guardar |
| Operación repetitiva | Secuencia predecible y consistente, sin navegación compleja |

## Momentos operativos

| Momento | Persona que captura | Riesgo principal | Valor de la solución |
|---|---|---|---|
| Pedido de ingredientes | Chef | Solicitar cantidades erróneas o innecesarias | Calcular necesidades desde recetas y validar el pedido |
| Inventario físico | Operario de bodega | Confundir producto, unidad o cantidad | Guiar el conteo y detectar anomalías antes de guardar |
| Legalización post-servicio | Responsable operativo | Registrar mal lo usado frente a lo pedido | Comparar pedido, uso real y desviaciones |

## Inicio: contexto de bodega y selección segura de producto

La primera pantalla establece la bodega cuyo stock se va a contar. La siguiente —e inmediatamente crítica— es elegir el producto: si se elige mal, el resto del flujo puede ser correcto y aun así registrar un conteo inválido. Como una hoja puede tener entre decenas y más de trescientos artículos, no se deben mostrar todos como una pared de tarjetas ni exigir que el operario conozca códigos.

### Composición propuesta

```text
[ ¿Qué producto vas a contar? ]      [ 📷 Escanear ]
[ 🔎 Buscar por nombre o palabra ]

[ Favoritos o frecuentes ]
[ 🖼️ Aceite          ] [ 🖼️ Arroz           ] [ 🖼️ Harina          ]
[ 🖼️ Azúcar          ] [ 🖼️ Leche           ] [ 🖼️ Pollo           ]

[ Ver categorías ]
[ Granos ] [ Lácteos ] [ Carnes ] [ Frutas y verduras ] [ Bebidas ]

[ Resultados filtrados: tarjetas grandes ]
[ Imagen ]  Nombre del producto
           Unidad permitida · Código corto
```

### Reglas para los recuadros

| Elemento | Decisión |
|---|---|
| Tarjeta | Imagen/ícono reconocible, nombre corto y unidad permitida siempre visible |
| Tamaño | Área táctil amplia y separación generosa para uso con guantes |
| Prioridad | Mostrar primero productos frecuentes de la sesión o del histórico; nunca todo el catálogo |
| Búsqueda | Filtrar por nombre y sinónimos; no requerir código técnico |
| Categorías | Servir de segunda vía de exploración, no como requisito inicial |
| Escaneo | Ser un atajo paralelo para artículos con código de barras |
| Confirmación de identidad | Al tocar una tarjeta, mostrar nombre completo, unidad y código antes de pasar a cantidad |
| Progreso | Marcar visualmente los productos ya contados para evitar duplicados |

### Antes de elegir producto: contexto de bodega

La bodega **sí debe ser el primer contexto operativo** cuando el conteo depende de su stock. Seleccionarla primero permite cargar únicamente los productos y existencias relevantes; después, la selección de producto sigue siendo la decisión crítica del conteo.

El Excel enumera 48 bodegas o puntos operativos. Por eso no conviene mostrarlos como una lista plana de 48 tarjetas. La pantalla debe aplicar revelación progresiva:

```text
[ ¿Dónde vas a contar hoy? ]

[ 🏪 Restaurantes y autoservicios ] [ 🥪 Kioscos y móviles ]
[ 🧺 Tiendas y cafeterías          ] [ 📦 Almacenes y suministros ]
[ 🧁 Producción y especiales       ]

Al elegir un tipo:
[ Restaurante Las Fuentes ] [ Restaurante Fonda ] [ Restaurante Nutrias ]
```

| Regla | Decisión |
|---|---|
| Primer nivel | Mostrar 5–6 tipos operativos con ícono y nombre, no las 48 ubicaciones |
| Segundo nivel | Mostrar solo las bodegas de ese tipo en tarjetas grandes |
| Confirmación | Mostrar la bodega elegida como contexto persistente antes de cargar productos |
| Catálogo siguiente | Cargar únicamente su stock y productos válidos; luego ofrecer búsqueda, frecuentes, categorías y escáner |
| Datos de origen | Normalizar nombres duplicados o variantes (`cafetería acuario`, `caf. acuario`; `kiosco`, `móvil`) antes de presentarlos |
| Toque | Mantener tarjetas grandes y separadas; W3C establece un mínimo de 24×24 CSS px para objetivos táctiles o espaciado equivalente |

Con esta estructura, el usuario no administra bodegas: simplemente declara **dónde está contando**, y el sistema elimina productos que no pertenecen a ese contexto.

### La bodega es una sesión de trabajo, no un paso repetido

La selección de tipo y bodega ocurre **una vez al comenzar la jornada o sesión de conteo**. Desde ese momento, la bodega activa permanece visible en la barra superior y filtra todo el catálogo y stock que verá el operario.

```text
Inicio de sesión → tipo de bodega → bodega activa → contar todos sus productos
                                              └─ Cambiar bodega (acción excepcional)
```

| Situación | Comportamiento |
|---|---|
| Inicio de jornada | Pedir tipo y bodega una sola vez |
| Conteo normal | Mantener la bodega activa en toda pantalla y cargar exclusivamente su stock |
| Cambio excepcional | Botón secundario `Cambiar bodega` en la barra superior, nunca junto a la acción principal de conteo |
| Antes de cambiar | Mostrar confirmación con la bodega actual y destino; advertir que se abandona el contexto actual |
| Conteos ya confirmados | Conservarlos vinculados a la bodega original; no trasladarlos al nuevo contexto |
| Conteo sin confirmar | Pedir confirmación antes de descartarlo o permitir volver a editarlo |

La acción normal es **continuar contando**. Cambiar de bodega debe ser fácil de encontrar, pero deliberadamente menos prominente para evitar que un toque accidental altere el catálogo y el contexto del inventario.

### Diagrama del flujo de sesión

```mermaid
flowchart TD
    %% La bodega se selecciona solo al iniciar una jornada o sesión.
    A([Inicio de jornada]) --> B[Elegir tipo de bodega]
    B --> C[Elegir bodega]
    C --> D[Guardar bodega activa en la sesión]

    %% Desde este punto, solo se consulta el stock de la bodega activa.
    D --> E[Mostrar catálogo y stock de la bodega]
    E --> F[Elegir producto]

    %% El producto seleccionado restringe las unidades disponibles.
    F --> G[Ingresar cantidad con teclado numérico]
    G --> H[Elegir unidad permitida]
    H --> I{¿Producto, cantidad y unidad son válidos?}

    %% Una anomalía no se guarda: se explica y el operario corrige.
    I -- No --> J[Mostrar alerta y pedir corrección]
    J --> F

    %% Un conteo confirmado queda asociado a la bodega activa.
    I -- Sí --> K[Confirmar y guardar conteo]
    K --> L[Mostrar confirmación breve]

    %% Cada confirmación reinicia inmediatamente el conteo de otro producto.
    L --> F

    %% Cambiar bodega existe, pero es una acción excepcional y visible en la barra superior.
    E -. Cambiar bodega .-> M{¿Hay un conteo sin confirmar?}
    M -- Sí --> N[Confirmar descartar o volver a editar]
    N --> B
    M -- No --> B

    %% Finalizar es una acción explícita de la sesión; no depende de una pregunta tras cada producto.
    E -. Finalizar sesión .-> O([Cerrar conteo de la bodega])
```


### Identificador de bodega en el Excel

Se verificó que la hoja `BODEGAS DISPONIBLES` tiene 48 registros y la columna `CANTIDAD` contiene una secuencia única de `1` a `48`. Aunque el encabezado no dice explícitamente `código`, puede usarse como **identificador temporal de bodega** para relacionar la sesión y los conteos. Debe conservarse el nombre normalizado como etiqueta visible.

### Estado actual del repositorio

`ProductPick.tsx` ya tiene tarjetas, paginación, escáner y marca de productos contados. Su limitación actual es que depende de una bodega elegida previamente y presenta una lista priorizada con “ver más”; para el enfoque acordado debe evolucionar hacia búsqueda, categorías y productos frecuentes como entradas principales.

## Catálogo inicial y contexto de recetas

El archivo fuente identificado es `contexto/BODEGAS Y STOCK.xlsx`. No contiene recetas; contiene el catálogo de artículos y el stock disponible, organizado por bodega o punto operativo.

| Contenido | Uso en la experiencia |
|---|---|
| `Artículo` | Nombre visible en las tarjetas de producto |
| `Nr.Artículo` | Identificador técnico para persistir y exportar al ERP |
| `Unidad` | Unidad permitida; debe condicionar el paso de unidad |
| `SD` | Stock de referencia para validaciones, no un valor que el usuario deba editar |
| Hoja de stock | Contexto de disponibilidad; puede asignarse a la sesión sin iniciar el flujo por bodega |

### Hallazgos del archivo

- Tiene una hoja de bodegas disponibles y ocho hojas de stock.
- Las hojas de alimentos y bebidas contienen productos en `Kilogram`, `Liter`, `Unidad` y `Portion`; esto permite restringir las unidades válidas por producto.
- Existen artículos sin `Nr.Artículo` y registros con `SD` negativo. Son datos de origen que requieren una clave de respaldo y una validación explícita; la interfaz no debe esconderlos ni permitir que el operario los corrija libremente.
- Las recetas estándar no están en este Excel. Deben tratarse como otra fuente de contexto: sirven para proponer o validar cantidades esperadas, no para reemplazar el catálogo visible de productos.

### Decisión de producto derivada

Después de elegir el tipo y la bodega, la pantalla ofrece el **catálogo de productos de ese stock** —tarjetas, búsqueda asistida o categorías—. Al elegir un producto, el sistema conoce su unidad permitida y, cuando exista, su stock y contexto de receta. El usuario no administra catálogo, bodegas ni recetas.

## Validación inteligente: evitar el error antes de guardar

La validación es el núcleo de la solución. Debe ocurrir después de ingresar cantidad y unidad, antes de confirmar, y explicar qué dato parece incorrecto y por qué. Una alerta nunca bloquea sin mostrar una corrección posible.

**Enfoque de la hackathon:** detectar anomalías en el dato que el operario está por registrar, usando el Excel como referencia de la combinación `bodega + producto + unidad + stock (SD)`. No se busca auditar ni corregir el Excel; se busca impedir que un registro improbable llegue limpio al ERP sin revisión.

### Lo que el Excel sí permite aprender

El Excel contiene una foto inicial de **1.405 registros de stock**, distribuidos en 936 productos normalizados y 48 bodegas. De esos productos, 341 aparecen en más de una ubicación. Cada producto normalizado mantiene una sola unidad en el archivo; por tanto, la unidad permitida es una regla sólida.

El campo `SD` sirve como línea base de stock por combinación **bodega + producto**, no como verdad absoluta: hay 79 valores negativos y 252 registros sin código de artículo. Las variaciones entre bodegas también son muy amplias; por ejemplo, el tomate chonto va de 2,14 a 484 kg según la ubicación. Por eso no se debe comparar un conteo contra el promedio global de otras bodegas.

> Conclusión: el Excel permite validaciones determinísticas y una línea base inicial. Para detectar comportamiento realmente anómalo se necesita acumular los conteos confirmados de esta aplicación por bodega y producto.

### Capas de validación

| Nivel | Regla | Fuente | Acción de interfaz |
|---|---|---|---|
| Básica — identidad | El producto pertenece a la bodega activa | Hoja de stock de la bodega | Bloquear: “Este producto no hace parte del inventario de Restaurante Las Fuentes.” |
| Básica — unidad | La unidad coincide con la unidad permitida del producto | Columna `Unidad` | Bloquear y mostrar únicamente la unidad válida |
| Básica — cantidad | El valor es numérico y no negativo | Entrada del operario | Bloquear: “Ingresá una cantidad válida.” El cero se permite, pero pasa a revisión |
| Básica — duplicado | El producto ya fue confirmado en esta sesión | Conteos de la sesión | Advertir: “Ya contaste Aceite: 30 L. ¿Querés corregirlo o registrar una actualización?” |
| Contextual | El conteo difiere materialmente del `SD` de esa bodega | Columna `SD` | Advertir; nunca bloquear por sí solo |
| Avanzada — patrón de cero | El valor es aproximadamente 10× o 0,1× del valor esperado | `SD` o histórico por bodega+producto | Advertir: “Registraste 90 kg. El valor habitual es cercano a 9 kg. ¿Quizás agregaste un cero?” |
| Avanzada — anomalía robusta | El valor queda fuera del rango histórico de esa combinación | Conteos confirmados posteriores | Advertir con rango esperado y permitir confirmar una excepción |
| Calidad de fuente | El artículo no tiene código o su `SD` es negativo | Excel | No culpar al operario: mostrar “Referencia de sistema no confiable; verificá visualmente.” |

### Reglas de validación v1

Las reglas se evalúan en este orden. Una regla **bloqueante** impide guardar; una **alerta** permite continuar solamente con confirmación explícita y queda auditada.

| ID | Tipo | Regla | Resultado |
|---|---|---|---|
| `VAL-01` | Bloqueante | Debe existir una bodega activa en la sesión | No iniciar el conteo sin contexto de stock |
| `VAL-02` | Bloqueante | El producto debe pertenecer al catálogo de la bodega activa | Rechazar producto fuera de contexto |
| `VAL-03` | Bloqueante | La unidad debe coincidir con la unidad permitida del producto | Mostrar solo la unidad válida; no dejar elegir otra |
| `VAL-04` | Bloqueante | La cantidad debe ser numérica y mayor o igual a cero | Rechazar texto, vacío y negativos |
| `VAL-05` | Alerta | Cantidad cero con una referencia `SD` positiva | Pedir confirmar: “Registraste 0. ¿Está agotado este producto?” |
| `VAL-06` | Alerta | El producto ya fue confirmado durante la sesión actual | Ofrecer corregir el conteo previo o confirmar una actualización |
| `VAL-07` | Alerta de fuente | El artículo no tiene código o su `SD` es negativo | Informar que la referencia no es confiable; no atribuir el problema al operario |
| `ANM-01` | Alerta alta | La cantidad ingresada es entre 8× y 12×, o entre 0,08× y 0,125×, de la referencia positiva | Señalar posible cero agregado u omitido |
| `ANM-02` | Alerta media | La cantidad es mayor a 3× o menor a un tercio de la referencia positiva, sin coincidir con `ANM-01` | Solicitar revisión por diferencia material |
| `ANM-03` | Alerta alta | Con al menos 3 conteos históricos, el valor se aleja más de 3 desviaciones robustas de la mediana de `bodega + producto` | Señalar que está fuera del patrón histórico local |

#### Precedencia y excepciones

1. `VAL-01` a `VAL-04` se resuelven antes de cualquier anomalía.
2. Si existe `VAL-07`, no se ejecutan `ANM-01` ni `ANM-02` contra `SD`: una referencia negativa o incompleta no es base válida para juzgar al operario.
3. `ANM-01` tiene prioridad sobre `ANM-02`: el patrón de cero es más explicable y útil que una diferencia genérica.
4. Una alerta no modifica la cantidad. El operario puede corregir o elegir **Confirmar de todos modos**; esa excepción se registra con hora, usuario, bodega, producto, valor y regla disparada.

#### Ejemplos ejecutables

| Referencia `SD` | Registro | Regla | Mensaje |
|---:|---:|---|---|
| 9 kg | 90 kg | `ANM-01` | “Registraste 90 kg. La referencia es 9 kg. ¿Quizás agregaste un cero?” |
| 9 kg | 0,9 kg | `ANM-01` | “Registraste 0,9 kg. La referencia es 9 kg. ¿Quizás omitiste un cero?” |
| 20 L | 75 L | `ANM-02` | “Registraste 75 L; la referencia es 20 L. Revisá la cantidad antes de guardar.” |
| 30 unidades | 0 | `VAL-05` | “Registraste 0. ¿Confirmás que el producto está agotado?” |
| `SD = -5` | 8 kg | `VAL-07` | “La referencia del sistema no es confiable. Verificá visualmente antes de confirmar.” |

### Patrones que se deben aprender después de cada conteo confirmado

Para cada combinación `bodegaId + productoId`, guardar: fecha, cantidad, unidad, operario y si la alerta fue confirmada como excepción. Con al menos tres conteos históricos, calcular una mediana y un rango robusto. Solo entonces una alerta puede decir “normalmente está entre X y Y”; antes de eso debe referirse con cautela al `SD` inicial.

### Contrato de una alerta clara

```text
⚠️ Revisá la cantidad

Registraste: 90 kg de tomate chonto
Referencia de esta bodega: cerca de 9 kg

¿Quizás agregaste un cero?

[ Corregir cantidad ]   [ Confirmar de todos modos ]
```

La alerta debe contener siempre: **el dato ingresado**, **la referencia concreta**, **la posible causa** y **dos acciones inequívocas**. Nunca usar mensajes genéricos como “valor inválido” cuando el dato es posible pero inusual.

## Comparación con los criterios del reto

| Criterio del reto | Respuesta de la solución | Estado |
|---|---|---|
| Reemplazar o complementar “papel + digitar” con una captura más natural | Web táctil guiada para registrar directamente el conteo; elimina la transcripción posterior | **Cumple** |
| Reconocer ingrediente, cantidad y unidad sin ambigüedad | Catálogo filtrado por bodega, unidades restringidas por producto y teclado numérico | **Cumple** |
| Detectar anomalías antes de guardar | Reglas básicas y alertas contextuales contra `bodega + producto + unidad + SD`; patrón de cero y aprendizaje histórico posterior | **Cumple — diferencial principal** |
| Usar recetas estándar para calcular necesidades | Las recetas quedan como fuente futura para sugerir/validar pedidos; no forman parte del conteo físico inicial | **Parcial / siguiente alcance** |
| Reportar pedido vs. uso, subutilización y sobrepedido | No está incluido en el flujo de conteo definido | **Pendiente — plus** |
| Alimentar al ERP con datos correctos | Cada conteo confirmado queda trazado con bodega, producto, unidad, cantidad y decisión de excepción | **Cumple** |
| No reemplazar ni integrar realmente el ERP | La solución funciona como capa previa de captura y validación | **Cumple** |

### Posicionamiento para la demo

La demo no debe venderse como “una app para contar inventario”. Debe presentarse como una **capa de captura inteligente que transforma conteos manuales en datos confiables para el ERP**.

Su historia es simple:

1. el operario elige su bodega una vez;
2. registra productos de forma rápida y repetible;
3. el sistema detecta un dato improbable antes de que se guarde;
4. solo los datos revisados y trazables salen hacia el ERP.

### Brecha honesta

La solución cumple plenamente el problema principal y los tres primeros criterios de evaluación. Para cubrir el reto completo, el siguiente incremento debe aprovechar recetas estándar para el flujo de pedido; los reportes son un diferenciador adicional, no el núcleo que debe distraer de la validación.

## Límites explícitos

- No reemplazar el ERP.
- No hacer integración real con el ERP.
- No gestionar proveedores, pagos, recetas ni menús.
- Trabajar con datos anonimizados y sintéticos.

## Hipótesis inicial

El mayor valor no está en “usar IA” como fin, sino en combinar captura de baja fricción con reglas verificables: catálogo y unidades permitidas, recetas estándar, histórico y confirmaciones claras.

## Preguntas abiertas

- [x] El flujo principal de la demo es capturar el conteo de un ingrediente/producto y eliminar su transcripción posterior.
- [x] La voz es complementaria; el flujo principal es visual y táctil por el ruido de bodega.
- [ ] ¿Qué evidencia necesitaremos mostrar para demostrar que evitamos errores?
- [ ] ¿Qué reporte mínimo refuerza el valor de negocio?

## Próximo paso

Definir la secuencia mínima para capturar un ingrediente: producto → cantidad → unidad → validación → confirmación.
