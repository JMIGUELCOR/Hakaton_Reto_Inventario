# Feature Specification: Captura de Inventario Guiada en 5 Pasos

**Feature Branch**: `001-captura-inventario-guiada`

**Created**: 2026-07-23

**Status**: Draft

**Input**: User description: "Sistema de captura de inventarios en 5 pasos guiados: (1) el usuario selecciona el almacén mediante tarjetas grandes (Cocina, Refrigeración, Bebidas, Limpieza); (2) selecciona el producto de una lista priorizada automáticamente por la IA según frecuencia de uso; (3) ajusta la cantidad con botones +/- o teclado numérico; (4) selecciona la unidad mediante íconos (Caja, Bolsa, Kilogramos, Botella, Unidad), restringida a las unidades válidas para ese producto; (5) la IA resume el registro en lenguaje natural y pide confirmación sí/no antes de guardar. La IA debe: rechazar unidades no válidas para el producto, alertar si la cantidad se desvía fuertemente del histórico de esa bodega, y detectar si el producto ya fue registrado en la sesión preguntando si reemplazar o sumar."

## Clarifications

### Session 2026-07-23

- Q: ¿Con qué se identifica de forma única a un producto dentro de una bodega para
  validar catálogo y detectar duplicados/anomalías? → A: ID único (`Nr.Artículo`)
  cuando existe; si no existe, nombre normalizado como respaldo.
- Q: ¿Cómo localiza el operario un producto que no está en la lista priorizada, en una
  bodega con cientos de referencias, sin escribir texto? → A: Escaneo de código de
  barras con la cámara/lector de la tablet como vía alterna, con navegación visual
  como respaldo si el producto no tiene código.
- Q: ¿Cómo se captura una cantidad expresada como combinación de unidades (p. ej. "una
  caja y tres unidades sueltas")? → A: Se reutiliza el flujo de duplicado/sumar (FR-012):
  el operario registra "1 caja" y luego "3 unidad" del mismo producto como dos registros
  secuenciales; el sistema detecta el duplicado en la sesión y ofrece sumarlos. No se
  construye una pantalla de cantidad compuesta.
- Q: ¿Puede haber varios operarios contando al mismo tiempo? → A: Sí, ambos casos aplican:
  (1) operarios distintos contando bodegas diferentes en paralelo, cada una con su propia
  sesión de conteo independiente; y (2) varios operarios contando la MISMA bodega al mismo
  tiempo, cada uno desde su propia tablet, compartiendo en tiempo real la sesión de conteo
  de esa bodega (la detección de duplicados y anomalías considera los registros de todos
  los operarios activos en esa bodega, no solo los de un dispositivo).
- Q: ¿Cómo se identifica a cada operario para atribuir sus registros y evitar que uno se
  haga pasar por otro (riesgo de fraude/descuadre atribuido a la persona equivocada)? → A:
  Inicio de sesión mediante PIN numérico personal (ingresado con teclado numérico grande,
  no usuario/contraseña tradicional), antes de seleccionar el almacén.
- Q: ¿Cuánto histórico necesita un producto/bodega antes de que se active la detección de
  anomalías (FR-011)? → A: Al menos 6 meses de datos de conteo acumulados para ese
  producto en esa bodega; antes de eso, la función permanece inactiva solo para ese
  producto/bodega específico (no para todo el sistema).
- Q: Para el demo de 5 días no existen 6 meses de datos reales acumulados por la app —
  ¿cómo se demuestra la función de anomalías en el MVP? → A: Se precarga/simula un
  histórico base por producto/bodega a partir de los datos ya existentes en
  `BODEGAS Y STOCK.xlsx` (usando un rango derivado de ese archivo), tratándolo como si el
  mínimo de histórico ya estuviera cumplido. La regla de 6 meses (FR-011) sigue siendo el
  comportamiento objetivo de producción; el precargado es únicamente un atajo de datos
  para el MVP.
- Q: ¿La captura incluye voz? → A: Sí, como doble captura cruzada (no como canal único):
  el operario dice la cantidad en voz alta y el sistema la transcribe y coteja contra lo
  digitado en la tablet; si no coinciden (dijo "nueve" pero tocó 90), alerta antes de
  guardar. La tablet sigue siendo el canal primario y la fuente de verdad; la voz degrada
  de forma elegante (si no hay micrófono, hay ruido o no se reconoce, el flujo continúa
  solo con la tablet). Alineado con el Paso 5 de `contexto/Solucion_borrador.docx`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Completar un conteo mediante el flujo guiado de 5 pasos (Priority: P1)

Un operario de bodega entra a la aplicación en su tablet, se identifica con su PIN
personal, selecciona el almacén que va a contar, elige un producto de la lista visual,
ajusta la cantidad contada, selecciona la unidad de medida y confirma el registro — todo
mediante toques sobre tarjetas, botones grandes y el teclado numérico, sin escribir texto
en ningún momento.

**Why this priority**: Es el flujo mínimo que reemplaza "papel + digitar". Sin este flujo
completo no existe producto demostrable; es el corazón de la misión del reto.

**Independent Test**: Se puede probar de punta a punta seleccionando un almacén, un
producto, una cantidad y una unidad, confirmando, y verificando que el registro queda
guardado con esos cuatro datos correctos — sin necesitar las validaciones de IA de las
otras historias.

**Acceptance Scenarios**:

1. **Given** el operario abre la aplicación en la tablet, **When** ingresa su PIN numérico
   personal en el teclado numérico grande, **Then** el sistema lo identifica como ese
   operario y avanza a la pantalla de selección de almacén; si el PIN no coincide con
   ningún operario, el sistema muestra una alerta y no permite avanzar.
2. **Given** el operario está en la pantalla inicial (tras iniciar sesión), **When**
   selecciona una tarjeta de almacén, **Then** el sistema avanza a la pantalla de selección
   de producto de ese almacén.
3. **Given** el operario está en la pantalla de selección de producto, **When** toca la
   tarjeta de un producto, **Then** el sistema avanza a la pantalla de cantidad sin haber
   requerido ninguna escritura de texto.
4. **Given** el operario está en la pantalla de selección de producto, **When** escanea el
   código de barras de un producto con la tablet, **Then** el sistema selecciona
   automáticamente ese producto y avanza a la pantalla de cantidad, igual que si lo
   hubiera tocado en una tarjeta.
5. **Given** el operario está en la pantalla de cantidad, **When** usa los botones +/- o el
   teclado numérico para fijar un valor (incluyendo decimales), **Then** el sistema muestra
   el valor actualizado y permite avanzar a la selección de unidad.
6. **Given** el operario está en la pantalla de unidad, **When** selecciona un ícono de
   unidad válida para el producto elegido, **Then** el sistema avanza a la pantalla de
   confirmación.
7. **Given** el operario está en la pantalla de confirmación, **When** el sistema muestra el
   resumen en lenguaje natural ("Vas a registrar nueve bolsas de Harina de cinco
   kilogramos") y el operario selecciona "Sí", **Then** el registro se guarda con almacén,
   producto, cantidad y unidad correctos, y el sistema regresa a la selección de producto
   para continuar contando en el mismo almacén.
8. **Given** el operario está en la pantalla de confirmación, **When** selecciona "No",
   **Then** el sistema le permite corregir producto, cantidad o unidad sin reiniciar el
   flujo desde el paso 1 ni perder el almacén seleccionado.

---

### User Story 2 - Rechazo de unidades no válidas para el producto (Priority: P1)

Mientras selecciona la unidad de medida, el operario solo ve y puede elegir unidades que
tengan sentido para el producto contado (p. ej. Harina no ofrece "Botella"; Aceite no
ofrece "Caja" si no aplica), y el sistema impide guardar cualquier combinación
producto-unidad inválida.

**Why this priority**: Es una de las cuatro funciones de IA explícitamente mandatadas y
ataca directamente la causa raíz mencionada en el reto: "gramos se confunden con kilos".
Se prueba de forma independiente seleccionando distintos productos y verificando las
unidades ofrecidas.

**Independent Test**: Seleccionar un producto con unidades restringidas conocidas y
verificar que (a) solo se listan íconos de unidades válidas para ese producto, y (b) si por
cualquier vía se intentara continuar con una unidad no válida, el sistema bloquea el avance
y muestra una alerta explicando por qué.

**Acceptance Scenarios**:

1. **Given** el operario seleccionó un producto con unidades permitidas conocidas (p. ej.
   Kilogramos y Bolsa), **When** llega a la pantalla de unidad, **Then** solo se muestran
   los íconos de esas unidades permitidas, no todas las unidades del sistema.
2. **Given** el producto seleccionado no tiene una unidad específica registrada como
   válida, **When** el operario intenta seleccionarla, **Then** el sistema muestra una
   alerta indicando que esa unidad no es válida para ese producto y no permite avanzar
   hasta elegir una unidad válida.

---

### User Story 3 - Alerta por desviación fuerte respecto al histórico (Priority: P2)

Antes de guardar el registro, el sistema compara la cantidad capturada contra el patrón
histórico de ese producto en esa bodega. Si la cantidad se aleja fuertemente de lo
habitual, se lo advierte al operario y le pide confirmar explícitamente que el valor es
correcto antes de continuar.

**Why this priority**: Es la "validación doble" central del reto (el ejemplo "9 cajas vs.
90"). Depende de que exista un producto e histórico de bodega, por lo que se apoya en la
Historia 1 pero es demostrable de forma aislada con datos de histórico de prueba.

**Independent Test**: Con un producto que tiene histórico conocido, capturar una cantidad
dentro del rango habitual (no debe alertar) y luego capturar una cantidad muy alejada del
histórico (debe alertar y pedir confirmación adicional antes de guardar).

**Acceptance Scenarios**:

1. **Given** un producto con histórico de conteos habituales para esa bodega, **When** el
   operario ingresa una cantidad dentro del rango normal, **Then** el sistema avanza a la
   confirmación final sin mostrar alerta de anomalía.
2. **Given** el mismo producto, **When** el operario ingresa una cantidad que se desvía
   fuertemente del histórico (p. ej. un orden de magnitud distinto), **Then** el sistema
   muestra una alerta indicando el valor habitual y pide confirmación explícita adicional
   antes de permitir continuar al resumen final.
3. **Given** un producto con menos de 6 meses de histórico de conteos acumulado en esa
   bodega, **When** el operario ingresa cualquier cantidad, **Then** el sistema no bloquea
   ni muestra alerta de anomalía por falta de datos suficientes de comparación.
4. **Given** un producto que acaba de alcanzar 6 meses de histórico acumulado en esa
   bodega, **When** el operario ingresa una cantidad que se desvía fuertemente del patrón
   de esos 6 meses, **Then** el sistema empieza a alertar para ese producto/bodega a partir
   de ese momento, igual que en el escenario 2.

---

### User Story 4 - Detección de producto duplicado en la sesión (Priority: P2)

Si el operario intenta registrar un producto que ya fue contado durante la sesión activa en
esa bodega, el sistema lo detecta antes de guardar y le pregunta si desea reemplazar el
registro anterior o sumarlo al nuevo conteo, en vez de crear un registro duplicado
silencioso.

**Why this priority**: Es una de las cuatro funciones de IA mandatadas y previene
descuadres típicos de re-conteo accidental. Es independientemente probable registrando el
mismo producto dos veces en una misma sesión.

**Independent Test**: Registrar un producto y confirmarlo; luego seleccionar el mismo
producto otra vez en la misma sesión y verificar que el sistema pregunta explícitamente si
reemplazar o sumar, en vez de guardar un segundo registro independiente.

**Acceptance Scenarios**:

1. **Given** un producto ya fue registrado y confirmado en la sesión de conteo activa,
   **When** el operario selecciona ese mismo producto de nuevo, **Then** el sistema, antes
   de guardar, pregunta si desea reemplazar el registro anterior o sumar la nueva cantidad
   a la existente.
2. **Given** el sistema mostró la pregunta de duplicado, **When** el operario elige
   "Reemplazar", **Then** el registro anterior de ese producto se actualiza con la nueva
   cantidad y unidad.
3. **Given** el sistema mostró la pregunta de duplicado, **When** el operario elige
   "Sumar", **Then** el registro de ese producto queda con la cantidad acumulada (anterior
   + nueva), respetando la unidad base.
4. **Given** el operario ya registró "1 Caja" de un producto en la sesión, **When** vuelve a
   seleccionar el mismo producto y registra "3 Unidad" (una combinación tipo "una caja y
   tres unidades sueltas"), **Then** el sistema detecta el duplicado, ofrece
   reemplazar/sumar, y al elegir "Sumar" convierte ambas cantidades a la unidad base del
   catálogo antes de acumularlas.

---

### User Story 5 - Doble captura cruzada por voz (Priority: P2)

Al registrar la cantidad, el operario también la dice en voz alta; el sistema la transcribe
y la coteja contra lo que digitó en la tablet. Si ambos canales no coinciden, alerta y pide
resolver la diferencia antes de guardar — una "validación doble" con dos capturas
independientes que ataca directamente el error clásico "9 → 90".

**Why this priority**: Es el mecanismo de captura más natural y el anti-error más fuerte del
reto (criterio "captura más natural" + "cero ambigüedad"), pero depende del flujo base (US1)
y añade reconocimiento de voz. Se prioriza después del flujo táctil para que el MVP sea
demostrable aunque la voz falle; la tablet es siempre la fuente de verdad.

**Independent Test**: Con el flujo de captura funcionando, decir en voz alta una cantidad
que coincide con la digitada (no debe alertar) y luego una que difiere (p. ej. decir "nueve"
y digitar 90) y verificar que el sistema alerta y exige resolver antes de guardar.

**Acceptance Scenarios**:

1. **Given** el operario está capturando la cantidad con micrófono disponible, **When** dice
   la cantidad en voz alta y coincide con la digitada en la tablet, **Then** el sistema no
   muestra alerta de discrepancia y permite continuar al resumen de confirmación.
2. **Given** el mismo paso, **When** la cantidad dicha en voz difiere de la digitada
   (p. ej. dijo "nueve" pero tocó 90), **Then** el sistema alerta mostrando ambos valores y
   exige que el operario resuelva cuál es el correcto antes de guardar.
3. **Given** no hay micrófono, el ambiente es muy ruidoso o la voz no se reconoce, **When**
   el operario captura la cantidad solo con la tablet, **Then** el sistema continúa el flujo
   sin bloquear (la voz es opcional; la tablet es la fuente de verdad).
4. **Given** el operario resolvió una discrepancia eligiendo el valor correcto, **When**
   confirma con "Sí", **Then** el registro se guarda con el valor resuelto y queda marcado
   que hubo cotejo por voz (para trazabilidad).

---

### Edge Cases

- ¿Qué pasa si el operario no encuentra el producto en la lista priorizada inicial? Puede
  escanear el código de barras del producto (vía rápida) o explorar el resto del catálogo
  del almacén mediante navegación visual (tarjetas/categorías adicionales), sin depender de
  un campo de texto como único medio de búsqueda.
- ¿Qué pasa si el código de barras escaneado no coincide con ningún producto del catálogo
  de esa bodega, o el escáner no logra leerlo? El sistema no bloquea el flujo: devuelve al
  operario a la navegación visual (lista priorizada o exploración por categorías) para que
  seleccione el producto por tarjeta.
- ¿Qué pasa si el operario ingresa una cantidad de cero? El sistema debe permitirlo
  (representa "sin existencias") pero puede tratarlo como caso a confirmar igual que
  cualquier otro valor.
- ¿Qué pasa si un producto no tiene ninguna unidad válida registrada en el catálogo? El
  sistema debe mostrar una alerta clara y no debe permitir continuar sin una unidad válida
  asociada (caso de datos incompletos del catálogo).
- ¿Qué pasa si el operario cierra la aplicación o pierde conexión a mitad del flujo (entre
  el paso 1 y el paso 5)? El registro no confirmado no debe haberse guardado.
- ¿Qué pasa si dos alertas aplican a la vez (unidad inválida y posible duplicado)? La
  validación de catálogo/unidad ocurre antes de la validación de anomalía o duplicado, de
  modo que el operario resuelve un problema a la vez.
- ¿Qué pasa si el operario responde "No" repetidamente en la confirmación final? Debe poder
  volver a cualquiera de los pasos (producto, cantidad, unidad) tantas veces como necesite
  sin perder el almacén seleccionado.
- ¿Qué pasa si dos operarios en la MISMA bodega confirman el mismo producto casi al mismo
  tiempo desde tablets distintas? El sistema lo trata como duplicado (igual que FR-012) en
  cuanto detecta el segundo registro, preguntando a ese operario si reemplazar o sumar, sin
  crear dos registros independientes silenciosos.
- ¿Qué pasa si un operario ingresa un PIN incorrecto? El sistema muestra una alerta genérica
  ("PIN incorrecto") sin indicar si el PIN existe o no, y le permite reintentar; no bloquea
  el dispositivo tras un número de intentos (fuera de alcance para este demo).
- ¿Qué pasa si el operario cierra sesión o la tablet se bloquea a mitad de un registro sin
  confirmar? El registro no confirmado no se guarda ni se atribuye a nadie (consistente con
  FR-013).
- ¿Qué pasa si el micrófono no está disponible o el navegador no soporta reconocimiento de
  voz? La doble captura por voz se desactiva de forma transparente y el flujo continúa solo
  con la tablet, sin bloquear ni mostrar error (la voz es una capa opcional).
- ¿Qué pasa si la voz se reconoce mal por el ruido de la bodega (transcripción dudosa)? El
  sistema trata la transcripción de baja confianza como "no reconocida": no genera una falsa
  alerta de discrepancia; si la confianza es suficiente y difiere de la tablet, sí alerta.
- ¿Qué pasa si la voz y la tablet difieren y el operario no resuelve la diferencia? El
  registro no se guarda hasta que elija un valor; nunca se persiste un dato en discrepancia
  sin resolver (consistente con Principio II y FR-013).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST presentar la selección de almacén como tarjetas grandes
  seleccionables (una por almacén disponible en el catálogo), sin campos de texto libre ni
  listas desplegables tradicionales.
- **FR-002**: El sistema MUST, tras seleccionar un almacén, mostrar una lista de productos
  de ese almacén ordenada automáticamente por frecuencia de uso/conteo histórico, de modo
  que los productos más probables aparezcan primero.
- **FR-003**: El sistema MUST permitir seleccionar un producto tocando su tarjeta, sin
  requerir que el operario escriba su nombre o código.
- **FR-004**: El sistema MUST permitir explorar el catálogo completo del almacén mediante
  navegación visual (categorías/tarjetas) cuando el producto buscado no aparezca en la
  lista priorizada inicial, manteniendo la selección por tarjetas como método principal.
- **FR-004a**: El sistema MUST ofrecer el escaneo de código de barras (cámara/lector de la
  tablet) como vía alterna y rápida para identificar un producto sin recorrer la
  navegación visual, seleccionando automáticamente el producto correspondiente cuando el
  código escaneado coincide con uno del catálogo de esa bodega.
- **FR-004b**: El sistema MUST, cuando el código escaneado no coincida con ningún producto
  del catálogo o el producto no tenga código de barras registrado, devolver al operario a
  la navegación visual (lista priorizada o exploración por categorías) sin bloquear el
  flujo.
- **FR-005**: El sistema MUST permitir ajustar la cantidad mediante botones +/- y mediante
  un teclado numérico grande, aceptando valores decimales/fraccionarios para productos que
  se cuentan por peso o volumen.
- **FR-006**: El sistema MUST restringir los íconos de unidad ofrecidos en el paso de
  unidad únicamente a las unidades válidas para el producto seleccionado, ocultando las
  unidades no aplicables.
- **FR-007**: El sistema MUST rechazar el avance del flujo si se intenta continuar con una
  unidad no válida para el producto seleccionado, mostrando una alerta explicando la
  restricción antes de permitir corregirla.
- **FR-008**: El sistema MUST, en el último paso, generar un resumen en lenguaje natural del
  registro (almacén, producto, cantidad, unidad) y solicitar una confirmación explícita
  ("Sí" / "No") antes de guardar cualquier dato.
- **FR-009**: El sistema MUST, si el operario responde "No" en la confirmación, permitir
  corregir producto, cantidad o unidad sin reiniciar el flujo completo desde la selección de
  almacén.
- **FR-010**: El sistema MUST comparar la cantidad ingresada contra el histórico de ese
  producto en esa bodega y, cuando exista histórico suficiente y la cantidad se desvíe
  fuertemente del patrón habitual, mostrar una alerta y exigir confirmación explícita
  adicional antes de permitir continuar al resumen final.
- **FR-011**: El sistema MUST omitir la validación de anomalía histórica (sin bloquear ni
  alertar) cuando no exista histórico suficiente para ese producto/bodega. "Histórico
  suficiente" se define como al menos 6 meses de datos de conteo acumulados para ese
  producto en esa bodega; antes de alcanzar ese mínimo, la función de detección de
  anomalías permanece inactiva para ese producto/bodega específico (no para el sistema
  completo — cada producto/bodega activa la validación de forma independiente en cuanto
  junta su propio histórico mínimo).
- **FR-012**: El sistema MUST detectar si el producto seleccionado (identificado por ID, o
  por nombre normalizado cuando no tenga ID) ya fue registrado durante la sesión de conteo
  activa en esa bodega — incluso si la unidad del nuevo registro es distinta a la del
  registro anterior (p. ej. "1 Caja" seguido de "3 Unidad" del mismo producto) — y, en ese
  caso, preguntar explícitamente si el operario desea reemplazar el registro anterior o
  sumar la nueva cantidad al mismo, convirtiendo ambas a la unidad base del catálogo antes
  de acumular. Este mecanismo es también la forma en que el sistema soporta cantidades
  compuestas (p. ej. "una caja y tres unidades sueltas"), sin requerir una pantalla de
  cantidad compuesta separada.
- **FR-013**: El sistema MUST persistir cada registro únicamente después de la confirmación
  explícita "Sí" del operario en el paso de confirmación; ninguna acción de la IA (sugerir,
  validar, alertar) guarda datos por sí sola.
- **FR-014**: El sistema MUST permitir, tras confirmar un registro, continuar directamente
  con el conteo del siguiente producto del mismo almacén sin salir del flujo ni repetir la
  selección de almacén.
- **FR-015**: El sistema MUST dejar cada registro confirmado en un formato estructurado y
  limpio (almacén, producto, cantidad, unidad, marca de tiempo) listo para su posterior
  exportación o carga.
- **FR-016**: El sistema MUST permitir varias sesiones de conteo activas al mismo tiempo,
  una por cada almacén que se esté contando en paralelo por distintos operarios.
- **FR-017**: El sistema MUST, cuando dos o más operarios cuenten la misma bodega al mismo
  tiempo desde tablets distintas, compartir en tiempo (cuasi) real el estado de la sesión de
  conteo de esa bodega entre esos dispositivos, de modo que la detección de duplicados
  (FR-012) y la validación de anomalías (FR-010) consideren los registros de todos los
  operarios activos en esa bodega, no solo los del dispositivo local.
- **FR-018**: El sistema MUST exigir que el operario inicie sesión con un PIN numérico
  personal (ingresado mediante teclado numérico grande) antes de acceder a la selección de
  almacén; ninguna pantalla del flujo de conteo es accesible sin una sesión de operario
  identificada.
- **FR-019**: El sistema MUST rechazar el acceso y mostrar una alerta clara si el PIN
  ingresado no corresponde a ningún operario registrado, sin revelar cuál parte del PIN es
  incorrecta.
- **FR-020**: El sistema MUST atribuir cada registro de conteo confirmado (FR-013) al
  operario cuya sesión de PIN esté activa en ese dispositivo al momento de la confirmación.
- **FR-021**: El sistema MUST permitir que el operario diga la cantidad en voz alta durante
  la captura y transcribirla mediante reconocimiento de voz, como canal secundario paralelo
  a la entrada táctil (la tablet sigue siendo el canal primario y la fuente de verdad).
- **FR-022**: El sistema MUST cotejar la cantidad transcrita por voz contra la cantidad
  digitada en la tablet y, cuando difieran con confianza de reconocimiento suficiente,
  mostrar una alerta con ambos valores y exigir que el operario resuelva cuál es el correcto
  antes de guardar (doble captura cruzada / validación doble).
- **FR-023**: El sistema MUST degradar de forma elegante cuando la voz no esté disponible
  (sin micrófono, sin soporte del navegador, ambiente ruidoso o transcripción de baja
  confianza): el flujo de captura continúa solo con la tablet, sin bloquear ni mostrar error,
  y sin generar falsas alertas de discrepancia.
- **FR-024**: El sistema MUST NOT persistir un registro cuya cantidad de voz y de tablet
  estén en discrepancia sin resolver; solo se guarda tras la resolución y el "Sí" del
  operario (consistente con FR-013).

### Key Entities *(include if feature involves data)*

- **Almacén/Bodega**: Ubicación física a inventariar (p. ej. Cocina, Refrigeración,
  Bebidas, Limpieza y demás bodegas del catálogo real). Tiene un conjunto de productos
  asociados y un histórico de conteos propio.
- **Producto**: Artículo del catálogo a contar. Tiene nombre, identificador (puede estar
  ausente para algunos productos), código de barras (puede estar ausente), y un conjunto
  de unidades de medida permitidas. La identidad única del producto dentro de una bodega
  se determina por su ID (`Nr.Artículo`) cuando existe; si el producto no tiene ID en el
  catálogo, se usa su nombre normalizado como identificador de respaldo para validación de
  catálogo, unidades, anomalías y duplicados. El código de barras, cuando existe, es una
  vía adicional de búsqueda pero no reemplaza la regla de identidad única (ID o nombre).
- **Unidad de Medida**: Forma en que se cuenta un producto (Caja, Bolsa, Kilogramos,
  Botella, Unidad, entre otras). Cada producto solo acepta un subconjunto de unidades.
- **Operario**: Persona que realiza el conteo. Tiene nombre y un PIN numérico personal que
  lo identifica de forma única al iniciar sesión; ningún registro de conteo se crea sin una
  sesión de operario activa.
- **Registro de Conteo**: Resultado confirmado de contar un producto en un almacén:
  producto, cantidad, unidad, almacén, operario que lo registró y marca de tiempo.
  Opcionalmente incluye información de trazabilidad de la doble captura por voz: si hubo
  cotejo por voz, el valor transcrito y si coincidió o hubo que resolver una discrepancia.
- **Sesión de Conteo**: Conjunto de registros de conteo capturados durante el conteo activo
  de un almacén; se usa para detectar duplicados y validar anomalías. Es única por almacén
  y compartida en tiempo (cuasi) real por todos los operarios/tablets que estén contando esa
  misma bodega simultáneamente. Bodegas distintas mantienen sesiones independientes que
  pueden estar activas en paralelo.
- **Histórico de Existencias**: Cantidades habituales registradas previamente para un
  producto en un almacén; se usa como referencia para detectar anomalías.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un operario sin capacitación previa completa el registro de un producto (los
  5 pasos, sin incidencias) en menos de 20 segundos.
- **SC-002**: El sistema completa un conteo de principio a fin sin que el operario escriba
  texto libre en ningún paso del flujo principal.
- **SC-003**: El sistema alerta en el 100% de los intentos de guardar una combinación
  producto-unidad no válida, antes de persistir el registro.
- **SC-004**: El sistema alerta en el 100% de los casos donde existe histórico suficiente y
  la cantidad ingresada se desvía fuertemente (fuera del rango habitual) del patrón de esa
  bodega/producto.
- **SC-005**: El sistema detecta el 100% de los productos re-seleccionados dentro de la
  misma sesión de conteo, preguntando reemplazar/sumar antes de guardar.
- **SC-006**: Cero registros quedan guardados sin una confirmación explícita "Sí" del
  operario.
- **SC-007**: Un operario puede corregir un dato equivocado (producto, cantidad o unidad)
  sin tener que repetir la selección de almacén ni reiniciar todo el conteo.
- **SC-008**: Cuando dos operarios cuentan la misma bodega al mismo tiempo desde tablets
  distintas, el sistema detecta el 100% de los productos duplicados entre ambos, sin generar
  registros silenciosos duplicados ni pérdida de datos de ninguno de los dos.
- **SC-009**: El 100% de los registros de conteo confirmados queda atribuido de forma
  inequívoca al operario cuyo PIN estaba activo al confirmarlos, sin posibilidad de que un
  operario registre a nombre de otro.
- **SC-010**: Cuando la voz se reconoce con confianza suficiente y difiere de la cantidad
  digitada, el sistema detecta la discrepancia en el 100% de los casos y no guarda hasta
  resolverla; cuando la voz no está disponible o es de baja confianza, el flujo se completa
  igual solo con la tablet, sin falsas alertas.

## Assumptions

- Los nombres de almacén citados en el pedido ("Cocina", "Refrigeración", "Bebidas",
  "Limpieza") son ilustrativos del estilo de tarjeta; la lista real de almacenes proviene
  del catálogo existente (bodegas reales como Almacén Suministros, Restaurante Fuentes,
  Kiosco Taquilla, Zoológico, etc.).
- "Se desvía fuertemente del histórico" (US3/FR-010) se interpreta, por defecto, como una
  diferencia mayor a ±50% respecto al valor habitual reciente de ese producto/bodega, o un
  cambio de orden de magnitud (p. ej. 9 → 90, o 20 kg → 200 kg). Este umbral es un valor
  inicial razonable y puede calibrarse durante el desarrollo sin cambiar el comportamiento
  esperado de la historia de usuario. El requisito de mínimo 6 meses de histórico para
  activar la función (FR-011) sí es una regla confirmada, no un supuesto.
- La priorización de productos por "frecuencia de uso" (FR-002) se basa en la frecuencia
  histórica de conteo de ese producto en esa bodega; si no hay histórico previo, se usa un
  orden por defecto (p. ej. alfabético o el orden del catálogo).
- Un producto que no existe en el catálogo (no se puede encontrar ni siquiera explorando
  visualmente) queda fuera de alcance de esta funcionalidad: esta especificación cubre
  contar productos existentes en el catálogo, no darlos de alta.
- La confirmación final (paso 5) se resuelve con una respuesta binaria Sí/No mediante
  botones grandes, consistente con el Principio IV (una decisión por pantalla) de la
  constitución del proyecto.
- **Alcance de la doble captura por voz (US5)**: el cotejo por voz aplica, por defecto, a la
  **cantidad** (el dato más propenso al error "9 → 90"); reconocimiento en español. La voz
  es una capa opcional sobre la captura táctil, no la reemplaza. Extender el cotejo a la
  unidad o al producto es una mejora futura que no cambia el comportamiento base de esta
  historia. El reconocimiento de voz se realiza en el dispositivo/navegador (p. ej. Web
  Speech API); su precisión exacta depende del entorno y no se garantiza un umbral fijo en
  el MVP, por eso la degradación elegante (FR-023) es obligatoria.
- **Atajo de datos para el MVP (FR-011)**: como el demo de 5 días no puede esperar a
  acumular 6 meses de conteos reales generados por la app, el histórico base de cada
  producto/bodega se precarga/simula a partir de los datos ya existentes en
  `BODEGAS Y STOCK.xlsx` (p. ej. derivando un rango habitual a partir del stock
  disponible `SD` u otro campo de ese archivo), tratándolo como si el mínimo de 6 meses ya
  se hubiera cumplido. Esto es exclusivamente para hacer demostrable la función de
  anomalías dentro del plazo del hackathon (Principio VI); la regla real de 6 meses
  (FR-011) queda documentada como el comportamiento objetivo de producción, no como parte
  del MVP.
