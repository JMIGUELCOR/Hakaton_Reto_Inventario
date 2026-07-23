# Feature Specification: Requisición de Compra Basada en Recetas

**Feature Branch**: `002-requisicion-por-recetas`

**Created**: 2026-07-23

**Status**: Draft

**Input**: User description: "Sistema de requisición de compra basado en recetas estándar: el chef/colaborador indica cuántas porciones de un plato va a preparar (p. ej. 'hoy preparamos 50 ajiacos'), y el sistema usa el recetario estándar (plato → ingredientes × cantidad por porción) para calcular los insumos necesarios, los compara contra el stock actual capturado en el inventario, y muestra solo el faltante que hace falta pedir — sin ejecutar la compra real. Además genera reportes de valor agregado: qué se pidió vs. qué se usó realmente, insumos subutilizados y sobrepedidos. Para el MVP de 5 días, el recetario y los datos de consumo real pueden simularse/precargarse a partir de datos de ejemplo, ya que no existe un recetario real disponible todavía."

## Clarifications

### Session 2026-07-23

- Q: ¿Cómo se determina la cocina/bodega de referencia para el cálculo de stock? → A: El
  colaborador la selecciona con una tarjeta, como paso explícito antes de elegir el plato
  (mismo patrón que el Paso 1 de la especificación 001).
- Q: Si dos colaboradores declaran preparaciones distintas en la misma cocina casi al mismo
  tiempo y ambas necesitan el mismo insumo escaso, ¿el cálculo de la segunda descuenta lo
  que la primera ya "aparta", o cada cálculo se hace contra el stock en vivo? → A: Stock en
  vivo siempre; ninguna declaración/requisición reserva ni descuenta stock para las demás.
  Cada cálculo de faltante usa el stock actual del inventario en ese momento, sin importar
  otras declaraciones pendientes del mismo día/cocina.
- Q: El criterio de éxito habla de "9 kg de cebolla que se piden" — ¿la anomalía se valida
  solo sobre la entrada (porciones) o también sobre la cantidad de pedido resultante por
  ingrediente? → A: Ambas. Además de validar las porciones declaradas (FR-011), el sistema
  compara la cantidad de pedido calculada por cada ingrediente contra el histórico de
  pedidos de ese insumo en esa cocina, y alerta si se desvía fuertemente antes de confirmar
  la requisición (segunda capa de anomalía, a nivel de salida).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Calcular el faltante a pedir a partir de una receta y una cantidad de porciones (Priority: P1)

Un colaborador de cocina selecciona el plato que va a preparar y declara cuántas porciones
va a hacer (p. ej. "50 ajiacos"). El sistema calcula automáticamente los insumos
necesarios usando la receta estándar de ese plato, los compara contra el stock actual, y
muestra únicamente lo que falta pedir — sin ejecutar ninguna compra real.

**Why this priority**: Es el ejemplo central del criterio de éxito ("si el chef dice 'hoy
preparamos 50 ajiacos', calcula solo lo que hace falta pedir"). Sin este cálculo no hay
producto demostrable para este feature.

**Independent Test**: Se puede probar de punta a punta seleccionando un plato con receta
conocida, declarando una cantidad de porciones, y verificando que el faltante mostrado sea
exactamente (receta × porciones) − stock actual para cada insumo, sin depender de las
validaciones de anomalía o catálogo de las otras historias.

**Acceptance Scenarios**:

1. **Given** el colaborador inició sesión (mismo PIN que en la captura de inventario),
   **When** selecciona una tarjeta de cocina/bodega, **Then** el sistema avanza a la
   pantalla de selección de plato, y esa cocina/bodega queda fijada como referencia de
   stock para el resto del flujo.
2. **Given** el colaborador está en la pantalla de selección de plato, **When** selecciona
   un plato de una tarjeta del recetario estándar, **Then** el sistema avanza a la pantalla
   de cantidad de porciones.
3. **Given** el colaborador está en la pantalla de porciones, **When** fija un número con
   los botones +/- o el teclado numérico grande, **Then** el sistema calcula los insumos
   necesarios (cantidad por porción de la receta × número de porciones) para cada
   ingrediente del plato.
4. **Given** el sistema ya calculó los insumos necesarios, **When** los compara contra el
   stock actual de cada insumo en la cocina/bodega seleccionada en el paso 1, **Then** solo
   se muestran en el resumen los insumos cuyo faltante (necesario − stock) es mayor a cero;
   los insumos con stock suficiente no aparecen como pendientes de pedido.
5. **Given** todos los insumos del plato ya tienen stock suficiente, **When** el sistema
   termina el cálculo, **Then** muestra explícitamente "no hace falta pedir nada" en vez de
   una lista vacía sin contexto.
6. **Given** el sistema muestra el resumen de faltantes en lenguaje natural, **When** el
   colaborador confirma con "Sí", **Then** se genera un registro de requisición con la
   cocina/bodega, el plato, las porciones y la lista de insumos faltantes con sus
   cantidades; **When** responde "No", **Then** puede corregir el plato o la cantidad de
   porciones sin perder el progreso ni la cocina/bodega seleccionada.

---

### User Story 2 - Validar que los insumos de la receta existen en el catálogo (Priority: P2)

Antes de calcular el faltante, el sistema confirma que cada ingrediente de la receta del
plato elegido existe en el catálogo de productos. Si algún ingrediente no está en el
catálogo, lo señala en vez de omitirlo silenciosamente del cálculo.

**Why this priority**: Reutiliza la función de IA de validación de catálogo ya definida en
la constitución del proyecto, aplicada ahora a los ingredientes de una receta en vez de a
un producto contado directamente. Evita cálculos de faltante incompletos o silenciosamente
incorrectos.

**Independent Test**: Usar un plato cuya receta incluya un ingrediente que no existe en el
catálogo y verificar que el sistema lo señala explícitamente, sin dejar de calcular el
faltante de los demás ingredientes válidos de esa misma receta.

**Acceptance Scenarios**:

1. **Given** todos los ingredientes de la receta existen en el catálogo, **When** el
   sistema calcula el faltante, **Then** procede sin alertas de catálogo.
2. **Given** un ingrediente de la receta no existe en el catálogo de productos, **When** el
   sistema calcula el faltante, **Then** alerta explícitamente cuál ingrediente falta en el
   catálogo y continúa calculando el faltante del resto de ingredientes válidos.

---

### User Story 3 - Alertar cuando la cantidad declarada o el pedido resultante es atípico (Priority: P2)

Antes de confirmar la requisición, el sistema valida anomalías en dos niveles: (a) compara
la cantidad de porciones declarada para ese plato contra su histórico habitual; y (b)
compara la cantidad de pedido calculada para cada ingrediente contra el histórico de
pedidos de ese insumo en esa cocina. Si cualquiera se desvía fuertemente, pide confirmación
explícita adicional antes de continuar.

**Why this priority**: Reutiliza la función de detección de anomalías ya definida en la
constitución, aplicada tanto a la entrada (porciones declaradas) como a la salida (cantidad
de pedido por ingrediente). Previene pedidos desproporcionados por error de digitación
(p. ej. declarar 500 porciones en vez de 50) y también pedidos atípicos de un insumo
concreto (el ejemplo del reto: "normalmente se piden 9 kg de cebolla y hoy son 90").

**Independent Test**: (a) Con un plato con histórico de porciones, declarar una cantidad
normal (no debe alertar) y luego una muy alejada (debe alertar). (b) Con un insumo con
histórico de pedidos, provocar un pedido calculado muy alejado de lo habitual para ese
insumo y verificar que el sistema alerta antes de generar la requisición.

**Acceptance Scenarios**:

1. **Given** un plato con al menos 6 meses de histórico de declaraciones de porciones,
   **When** el colaborador declara una cantidad dentro del rango habitual, **Then** el
   sistema avanza al resumen de faltantes sin alerta de anomalía de porciones.
2. **Given** el mismo plato, **When** el colaborador declara una cantidad que se desvía
   fuertemente de lo habitual (p. ej. un orden de magnitud distinto, como 500 en vez de
   50), **Then** el sistema muestra una alerta indicando la cantidad habitual y exige
   confirmación explícita adicional antes de continuar al resumen de faltantes.
3. **Given** un plato con menos de 6 meses de histórico de declaraciones, **When** el
   colaborador declara cualquier cantidad de porciones, **Then** el sistema no bloquea ni
   alerta por falta de datos suficientes de comparación.
4. **Given** un insumo con al menos 6 meses de histórico de pedidos en esa cocina, **When**
   la cantidad de pedido calculada para ese insumo se desvía fuertemente de lo que
   normalmente se pide (p. ej. 9 kg habituales de cebolla frente a 90 kg calculados),
   **Then** el sistema muestra una alerta indicando la cantidad habitual de pedido de ese
   insumo y exige confirmación explícita adicional antes de generar la requisición.
5. **Given** un insumo con menos de 6 meses de histórico de pedidos en esa cocina, **When**
   su cantidad de pedido calculada tiene cualquier valor, **Then** el sistema no bloquea ni
   alerta por falta de datos suficientes de comparación para ese insumo.

---

### User Story 4 - Reportes de pedido vs. usado, subutilizados y sobrepedidos (Priority: P3)

El sistema genera un reporte que compara, por insumo, lo que se calculó/pidió a través de
este feature contra lo que realmente se usó, señalando insumos subutilizados (se pidió más
de lo que se usó) e insumos sobrepedidos.

**Why this priority**: Está marcado explícitamente como criterio que "suma puntos" (valor
agregado), no como núcleo del feature. Depende de que existan datos de uso real o
simulado, por lo que se prioriza después de las historias 1-3.

**Independent Test**: Con una requisición ya generada (Historia 1) y una cantidad de "uso
real" registrada (real o simulada) para ese mismo insumo, verificar que el reporte clasifica
correctamente el insumo como subutilizado, sobrepedido o dentro de lo esperado.

**Acceptance Scenarios**:

1. **Given** existen requisiciones generadas y datos de uso registrados para el mismo
   periodo, **When** se genera el reporte, **Then** cada insumo muestra la cantidad pedida,
   la cantidad usada y la diferencia entre ambas.
2. **Given** un insumo fue pedido en cantidad significativamente mayor a la usada, **When**
   se genera el reporte, **Then** ese insumo se marca como "subutilizado" / "sobrepedido".
3. **Given** no existen datos de uso real para un insumo en el periodo del reporte, **When**
   se genera el reporte, **Then** ese insumo se muestra como "sin dato de uso disponible" en
   vez de omitirse silenciosamente o mostrar un valor incorrecto.

---

### Edge Cases

- ¿Qué pasa si el plato seleccionado no tiene receta estándar registrada? El sistema lo
  indica explícitamente ("receta no disponible para este plato") y no permite continuar al
  cálculo de faltante para ese plato.
- ¿Qué pasa si el colaborador declara una cantidad de porciones igual a cero? El sistema lo
  permite pero no genera faltantes (equivale a "no se preparó nada"), sin necesidad de
  confirmación adicional de anomalía.
- ¿Qué pasa si el mismo plato se declara dos veces en la misma sesión/día? El sistema
  reutiliza el mismo mecanismo de duplicados que la captura de inventario: pregunta si
  sumar las porciones a la declaración anterior o reemplazarla.
- ¿Qué pasa si un ingrediente de receta no está en el catálogo? Se alerta (Historia 2) sin
  bloquear el cálculo de los demás ingredientes válidos de esa receta.
- ¿Qué pasa si no hay datos de consumo real disponibles para el reporte (Historia 4)? El
  reporte muestra ese insumo como "sin dato de uso disponible" en vez de fallar o inventar
  un valor.
- ¿Qué pasa si el stock actual de un insumo es negativo (faltante ya existente, según la
  lógica de `BODEGAS Y STOCK.xlsx`)? El faltante a pedir se calcula igual (necesario − stock
  actual), por lo que un stock negativo aumenta el faltante calculado en vez de reducirlo.
- ¿Qué pasa si dos colaboradores declaran preparaciones distintas en la misma cocina casi al
  mismo tiempo y ambas necesitan el mismo insumo escaso? Cada cálculo de faltante se hace
  contra el stock en vivo del inventario; ninguna declaración reserva ni descuenta stock
  para las demás, por lo que ambos cálculos pueden mostrar el mismo insumo como disponible
  aunque, combinados, superen el stock real (limitación conocida y aceptada para el MVP).
- ¿Qué pasa si las porciones declaradas son normales pero el pedido calculado de un insumo
  resulta atípico (p. ej. por un stock muy bajo que dispara un faltante grande)? La anomalía
  de pedido por insumo (FR-018) se dispara igual, de forma independiente a la anomalía de
  porciones, y pide confirmación antes de generar la requisición.
- ¿Qué pasa si un insumo no tiene histórico de pedidos suficiente (< 6 meses) en esa cocina?
  La anomalía de pedido para ese insumo permanece inactiva (FR-019), aunque otros insumos de
  la misma requisición sí puedan activarla si tienen su propio histórico.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-000**: El sistema MUST permitir seleccionar la cocina/bodega de referencia mediante
  una tarjeta grande, como primer paso del flujo (mismo patrón que la selección de almacén
  en la especificación 001), antes de elegir el plato; esa cocina/bodega es la referencia
  de stock para todo el cálculo posterior.
- **FR-001**: El sistema MUST permitir seleccionar el plato a preparar mediante tarjetas
  grandes del recetario estándar, sin campos de texto libre, consistente con el Principio
  III (selección visual, cero escritura) de la constitución del proyecto.
- **FR-002**: El sistema MUST permitir declarar la cantidad de porciones a preparar
  mediante botones +/- o teclado numérico grande, igual que la entrada de cantidad en la
  captura de inventario (001).
- **FR-003**: El sistema MUST calcular los insumos necesarios multiplicando la cantidad por
  porción de cada ingrediente de la receta del plato por el número de porciones declaradas.
- **FR-004**: El sistema MUST comparar cada insumo necesario contra el stock actual de ese
  producto en la cocina/bodega seleccionada en FR-000 (tomado de los datos de inventario) y
  calcular el faltante como (necesario − stock actual), sin permitir valores de faltante
  negativos (mínimo cero).
- **FR-005**: El sistema MUST mostrar en el resumen únicamente los insumos con faltante
  mayor a cero; los insumos con stock suficiente no se presentan como pendientes de pedido.
- **FR-006**: El sistema MUST, cuando no exista ningún insumo con faltante, mostrar
  explícitamente que no hace falta pedir nada para esa preparación.
- **FR-007**: El sistema MUST presentar el resultado en un resumen en lenguaje natural
  (plato, porciones, insumos a pedir con cantidad) y solicitar confirmación explícita
  ("Sí"/"No") antes de generar el registro de requisición, consistente con el Principio II
  (la IA no decide sin confirmación).
- **FR-008**: El sistema MUST NOT ejecutar ninguna compra real, pedido a proveedor ni pago;
  el resultado de la confirmación es únicamente un registro estructurado de requisición
  calculada.
- **FR-009**: El sistema MUST validar que cada ingrediente de la receta del plato
  seleccionado existe en el catálogo de productos antes de calcular el faltante.
- **FR-010**: El sistema MUST alertar explícitamente cuándo un ingrediente de receta no
  existe en el catálogo, sin omitirlo en silencio ni detener el cálculo del resto de
  ingredientes válidos de esa misma receta.
- **FR-011**: El sistema MUST comparar la cantidad de porciones declarada contra el
  histórico habitual de ese plato — cuando exista al menos 6 meses de histórico de
  declaraciones para ese plato (mismo umbral mínimo que FR-011 de la especificación
  001) — y, si se desvía fuertemente del patrón habitual, mostrar una alerta y exigir
  confirmación explícita adicional antes de continuar.
- **FR-012**: El sistema MUST omitir la validación de anomalía de porciones (sin bloquear
  ni alertar) cuando no exista histórico suficiente para ese plato específico.
- **FR-013**: El sistema MUST detectar si el mismo plato ya fue declarado en la sesión
  activa y, en ese caso, preguntar si sumar las porciones a la declaración anterior o
  reemplazarla, reutilizando el mismo mecanismo de duplicados de la especificación 001.
- **FR-014**: El sistema MUST dejar cada requisición confirmada en un formato estructurado
  (plato, porciones declaradas, insumos con cantidad faltante, fecha) listo para consulta o
  exportación.
- **FR-015**: El sistema MUST generar un reporte que compare, por insumo, la cantidad
  calculada/pedida a través de este feature contra la cantidad realmente usada, para el
  periodo consultado.
- **FR-016**: El sistema MUST señalar en el reporte los insumos subutilizados (usado
  significativamente menor a lo pedido) y los insumos sobrepedidos (pedido
  significativamente mayor a lo usado).
- **FR-017**: El sistema MUST mostrar un insumo como "sin dato de uso disponible" en el
  reporte cuando no exista información de consumo real ni simulada para ese insumo en el
  periodo consultado, en vez de omitirlo o mostrar un valor incorrecto.
- **FR-018**: El sistema MUST comparar la cantidad de pedido calculada para cada ingrediente
  (el faltante de FR-004) contra el histórico de pedidos de ese insumo en esa cocina y,
  cuando exista al menos 6 meses de histórico de pedidos para ese insumo y la cantidad se
  desvíe fuertemente del patrón habitual, mostrar una alerta (indicando la cantidad habitual
  de pedido de ese insumo) y exigir confirmación explícita adicional antes de generar la
  requisición. Esta validación es independiente y adicional a la anomalía de porciones
  (FR-011): puede dispararse aunque las porciones declaradas sean normales.
- **FR-019**: El sistema MUST omitir la validación de anomalía de pedido por insumo (sin
  bloquear ni alertar) cuando no exista histórico de pedidos suficiente para ese insumo en
  esa cocina; cada insumo activa esta validación de forma independiente en cuanto junta su
  propio histórico mínimo.

### Key Entities *(include if feature involves data)*

- **Plato/Receta**: Preparación estándar del recetario (p. ej. "Ajiaco"). Tiene nombre y una
  lista de ingredientes, cada uno con una cantidad requerida por porción y su unidad.
- **Ingrediente de Receta**: Vínculo entre un Plato/Receta y un Producto del catálogo
  existente (ver especificación 001), con la cantidad necesaria por porción.
- **Declaración de Preparación**: Registro de que un colaborador va a preparar N porciones
  de un plato, en una cocina/bodega y fecha/sesión determinadas; es la entrada que dispara
  el cálculo. La cocina/bodega se selecciona explícitamente como primer paso del flujo
  (FR-000) y es la referencia de stock para el cálculo de faltantes.
- **Cálculo de Requisición**: Resultado derivado de una Declaración de Preparación: por cada
  insumo de la receta, cantidad necesaria, stock actual al momento del cálculo, y faltante.
- **Requisición Confirmada**: Registro persistido tras la confirmación del colaborador:
  plato, porciones, insumos con cantidad faltante, fecha y quién la confirmó.
- **Registro de Uso/Consumo**: Cantidad realmente usada de un insumo en un periodo,
  utilizada únicamente para el reporte de la Historia 4 (pedido vs. usado).
- **Histórico de Pedidos por Insumo**: Cantidades habitualmente pedidas de un insumo en una
  cocina; se usa como referencia para la anomalía de pedido a nivel de salida (FR-018),
  de forma análoga al Histórico de Existencias de la especificación 001.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un colaborador calcula el faltante a pedir para un plato y una cantidad de
  porciones en menos de 20 segundos, sin escribir texto libre en ningún paso.
- **SC-002**: El 100% de los faltantes calculados son iguales a (necesario − stock actual),
  sin valores negativos.
- **SC-003**: El sistema alerta el 100% de los casos en que un ingrediente de receta no
  existe en el catálogo, antes de mostrar el resumen final de faltantes.
- **SC-004**: El sistema alerta el 100% de los casos donde existe histórico suficiente de
  ese plato y la cantidad de porciones declarada se desvía fuertemente de lo habitual.
- **SC-004b**: El sistema alerta el 100% de los casos donde existe histórico de pedidos
  suficiente de un insumo en esa cocina y la cantidad de pedido calculada para ese insumo se
  desvía fuertemente de lo que normalmente se pide, antes de generar la requisición.
- **SC-005**: Cero requisiciones quedan generadas sin una confirmación explícita "Sí" del
  colaborador.
- **SC-006**: El reporte de pedido vs. usado clasifica correctamente el 100% de los insumos
  con datos de uso disponibles como "subutilizado", "sobrepedido" o "dentro de lo
  esperado", y marca explícitamente los que no tienen dato de uso.

## Assumptions

- Para el MVP de 5 días, el recetario estándar (plato → ingredientes × cantidad por
  porción) se precarga/simula con datos de ejemplo, ya que no existe todavía un recetario
  real de Colsubsidio disponible. La lógica de cálculo (FR-003/FR-004) es independiente de
  si el recetario es real o simulado.
- El colaborador que declara la preparación inicia sesión con el mismo mecanismo de PIN
  numérico definido en la especificación 001 (captura de inventario), para mantener
  trazabilidad y consistencia de plataforma entre ambos features.
- El cálculo de stock disponible se hace sobre la cocina/bodega que el colaborador
  selecciona explícitamente al inicio del flujo (FR-000), con el mismo alcance de bodega
  usado en la captura de inventario (001); no se consolida stock entre sedes/cocinas
  distintas.
- El umbral de "se desvía fuertemente", tanto para la cantidad de porciones (FR-011) como
  para la cantidad de pedido por insumo (FR-018), usa el mismo criterio calibrable que la
  especificación 001 (±50% o cambio de orden de magnitud), y el mínimo de histórico
  ("6 meses") es el mismo definido en FR-011 de la especificación 001.
- **Atajo de datos para el MVP (FR-018)**: como el demo no puede esperar 6 meses de pedidos
  reales generados por la app, el Histórico de Pedidos por Insumo se precarga/simula a
  partir de los datos existentes en `BODEGAS Y STOCK.xlsx` (mismo enfoque que el histórico
  de anomalías de la especificación 001), tratándolo como si el mínimo ya estuviera
  cumplido. La regla de 6 meses queda como comportamiento objetivo de producción.
- **Confirmado**: una Requisición Confirmada es un registro de solo consulta: no reserva ni
  descuenta stock automáticamente, ni bloquea otras declaraciones concurrentes sobre el
  mismo insumo. El inventario solo cambia mediante conteos reales (especificación 001);
  cada cálculo de faltante siempre usa el stock en vivo, sin coordinarse con otras
  declaraciones pendientes del mismo día/cocina (limitación aceptada para el MVP).
- **Atajo de datos para el MVP (Historia 4 / FR-015)**: como no existe todavía un registro
  real de consumo en cocina, el "Registro de Uso/Consumo" se precarga/simula con datos de
  ejemplo para el demo, igual que el recetario. La regla de negocio del reporte (comparar
  pedido vs. usado y clasificar subutilizado/sobrepedido/sin dato) es la misma
  independientemente de si el dato de uso es real o simulado, por lo que sustituir el
  origen del dato en el futuro no cambia el comportamiento esperado de esta especificación.
