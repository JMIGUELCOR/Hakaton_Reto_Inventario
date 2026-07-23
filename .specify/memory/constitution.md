<!--
Sync Impact Report
- Version change: 1.1.0 → 1.2.0
- Modified principles:
  - III. Selección Visual: rationale actualizado — la voz NO está prohibida; se
    rechaza solo como CANAL ÚNICO de captura. La voz se admite como canal
    secundario de doble captura/verificación junto a la selección visual.
  - V. Alcance Acotado de la IA: añadida nota de alcance aclarando que la
    transcripción de voz (speech-to-text) es una MODALIDAD DE ENTRADA (como el
    escaneo de código de barras), y que el cotejo voz-vs-tablet es la
    implementación determinística de la "validación doble" ya implícita en el
    Principio II — no una 5ª función de IA.
- Added sections: none
- Modified sections:
  - Restricciones y Alcance del Dominio: añadida la voz como modalidad de entrada
    para doble captura cruzada, con degradación elegante (la tablet es la fuente
    de verdad si la voz no está disponible).
- Removed sections: none
- Rationale for amendment: el usuario aclaró (2026-07-23) que la solución debe
  incluir captura por voz como "confirmación doble" — decir la cantidad en voz
  alta y digitarla en la tablet, cotejando ambos canales — alineado con el Paso 5
  y la sección 3 de `contexto/Solucion_borrador.docx`. Esto corrige la lectura
  previa (que trataba el resumen de confirmación como solo texto) sin contradecir
  el rechazo de la voz como canal único.
- Templates requiring updates:
  - ✅ .specify/templates/plan-template.md (Constitution Check gate is dynamic, no edits needed)
  - ✅ .specify/templates/spec-template.md (generic, no constitution-specific references)
  - ✅ .specify/templates/tasks-template.md (tests already optional, consistent with Principle VI)
  - ✅ .specify/templates/checklist-template.md (generic, no edits needed)
  - ⚠ specs/001-captura-inventario-guiada/spec.md — actualizar para añadir la doble
    captura por voz (nueva historia, FRs, entidad, SC, edge cases)
  - ⚠ specs/001-.../plan.md + research.md + data-model.md + contracts/ — actualizar
    por la modalidad de voz (speech-to-text en frontend, cotejo determinístico)
  - ⚠ README.md / docs/quickstart.md — do not exist yet; create during /speckit-plan or /speckit-implement setup, referencing this constitution
- Follow-up TODOs: none

Historial de versiones previas:
- 1.0.0 → 1.1.0: recetario como fuente de verdad; requisición por recetas dentro
  de alcance (retiro de "pedidos de cocina, recetas o menús" de Fuera de alcance);
  cálculo de requisición aclarado como determinístico, no 5ª función de IA.
-->

# Captura Inteligente de Inventarios Constitution

## Core Principles

### I. Carga Cognitiva Cero sobre Flexibilidad Técnica

Toda decisión de diseño se evalúa primero por su impacto en la carga cognitiva del
operario de bodega, nunca por su elegancia técnica o flexibilidad de configuración.
Ante un conflicto entre "más flexible/configurable" y "más simple de usar en el
momento del conteo", se elige lo segundo. El operario NUNCA debe recordar códigos,
escribir nombres de productos o navegar listas largas para completar su tarea.

**Rationale**: El problema del reto no está en el sistema de inventario (ya es
sólido); está en el momento humano de captura. Reducir la fricción exactamente ahí
es el criterio de éxito principal del proyecto — cualquier característica que añada
carga cognitiva, aunque sea técnicamente superior, va en contra de la misión.

### II. La IA Asiste, No Decide

La IA (cualquier componente de validación, NLU o sugerencia) NUNCA persiste,
modifica o descarta un registro sin confirmación explícita del usuario. Toda
sugerencia, corrección o alerta generada por la IA se presenta como una pregunta o
propuesta que el operario acepta o rechaza — nunca como una acción ya ejecutada en
silencio. Las pantallas de confirmación son obligatorias antes de cualquier
escritura a la fuente de datos.

**Rationale**: La IA no sustituye al usuario; lo ayuda, valida sus decisiones y
minimiza la probabilidad de fallos. La confianza del operario en el sistema depende
de que la última palabra sea siempre suya.

### III. Selección Visual, Cero Formularios ni Escritura Manual

La interfaz se construye sobre tarjetas y botones grandes de selección visual
(estilo Kahoot), optimizados para uso con guantes, en movimiento y en ambientes
ruidosos o apurados de bodega. Los formularios de texto libre, las listas largas
para buscar/desplazar y la escritura manual de nombres, cantidades o unidades están
PROHIBIDOS como método primario de captura. La entrada numérica se permite
únicamente mediante teclado numérico grande o incrementadores +/-, nunca mediante
campos de texto libre.

La voz NO está prohibida: se rechaza únicamente como **canal único** de captura. Se
admite —y se recomienda— como **canal secundario de doble captura/verificación**: el
operario puede decir la cantidad en voz alta mientras la selecciona en la tablet, y
el sistema coteja ambos canales para detectar discrepancias (p. ej. dijo "nueve" pero
tocó 90). La selección visual/táctil sigue siendo el canal primario y la fuente de
verdad; la voz añade redundancia anti-error y degrada de forma elegante (si no hay
micrófono, hay ruido, o no se reconoce, el flujo continúa solo con la tablet).

**Rationale**: La investigación propia del equipo descartó la voz como canal único
por el ruido de bodega, la ambigüedad de nombres de productos parecidos y palabras
con significados múltiples ("caja", "paquete", "bolsa"). Pero, como describe el Paso 5
de `contexto/Solucion_borrador.docx`, la voz aporta valor como verificación: la
selección visual más la doble captura por voz reduce el error de interpretación mucho
más que cualquiera de los dos canales por separado.

### IV. Una Decisión por Pantalla

Cada pantalla del flujo presenta exactamente una decisión al operario (bodega,
producto, cantidad, unidad, confirmación). Combinar dos o más decisiones en una
misma pantalla, o exponer opciones no relacionadas con la decisión actual, viola
este principio y debe rediseñarse.

**Rationale**: Minimizar la carga cognitiva por paso es más importante que
minimizar el número de pantallas. Un flujo con más pasos simples es preferible a
uno con menos pasos complejos.

### V. Alcance Acotado de la IA: Solo Cuatro Funciones

La capa de IA se limita exclusiva y estrictamente a:

1. **Validar catálogo**: confirmar que el producto seleccionado existe en el
   catálogo de Colsubsidio.
2. **Validar unidades permitidas por producto**: confirmar que la unidad elegida es
   válida para ese producto específico (p. ej. Harina no se registra en litros).
3. **Detectar anomalías contra el histórico**: comparar el conteo contra el
   patrón histórico de esa bodega/producto y pedir confirmación explícita ante
   valores atípicos (p. ej. históricamente 9 cajas, hoy se reportan 90).
4. **Prevenir duplicados**: si un producto ya fue registrado en el conteo actual,
   preguntar si se debe reemplazar o sumar al registro anterior.

Cualquier otra capacidad de IA (recomendaciones proactivas no solicitadas,
automatización del conteo, o decisiones ejecutadas sin validación humana) está
fuera de alcance salvo que este principio se enmiende explícitamente.

**Nota de alcance (requisición)**: el cálculo de necesidades de pedido a partir de
recetas estándar (cantidad de platos a preparar × receta − stock actual = a pedir)
es una operación determinística sobre datos estructurados (recetario + catálogo +
inventario), no una decisión de IA — por lo tanto no amplía esta lista de cuatro
funciones. Las cuatro funciones de IA sí aplican sobre ese cálculo cuando
corresponda (p. ej. función 3, detectar anomalías, se usa también para alertar si
la cantidad de platos declarada por el chef se desvía fuertemente de lo habitual).

**Nota de alcance (voz)**: la transcripción de voz (speech-to-text) es una
**modalidad de entrada**, análoga al escaneo de código de barras — no una 5ª función
de IA. El cotejo entre lo dicho en voz y lo digitado en la tablet es una comparación
determinística y constituye la implementación concreta de la "validación doble" ya
implícita en el Principio II; alerta al operario ante discrepancia y nunca guarda sin
su confirmación. Por lo tanto tampoco amplía la lista de cuatro funciones.

**Rationale**: Fijar el límite de responsabilidad de la IA evita que el tiempo
limitado del hackathon se disperse en funcionalidades no solicitadas por el reto
ni por el usuario dueño del producto.

### VI. Ritmo de Hackathon: Demo Funcional en 5 Días

Toda decisión técnica y de alcance se optimiza para producir una demo funcional y
demostrable en 5 días, no una solución lista para producción. Se prefiere código
simple y directo sobre arquitecturas robustas de largo plazo; se prefiere mockear o
simplificar integraciones que no son evaluadas por el reto (p. ej. autenticación,
integración real con Oracle My Inventory) antes que construirlas por completo; el
trabajo se prioriza según lo que sea visible y demostrable en el flujo de captura
end-to-end, no según buenas prácticas de producción a largo plazo.

**Rationale**: Es una restricción real y fija del reto. Invertir tiempo escaso en
robustez de producción en vez de en un flujo demostrable completo reduce las
probabilidades de éxito en el hackathon.

## Restricciones y Alcance del Dominio

- **Dispositivo objetivo**: tablet corporativa. Los trabajadores no pueden usar
  teléfono personal (política de empresa); el diseño de interfaz asume pantalla
  tipo tablet, no móvil personal.
- **Modalidades de entrada**: selección visual/táctil (canal primario y fuente de
  verdad), escaneo de código de barras (identificación rápida) y voz (doble captura
  cruzada: el operario dice la cantidad y el sistema la coteja contra lo digitado).
  La voz degrada de forma elegante: si no hay micrófono, hay ruido o no se reconoce,
  el flujo continúa solo con la tablet, sin bloquear.
- **Conectividad**: se asume internet disponible en todas las bodegas. La
  validación en tiempo real contra catálogo e histórico puede depender de
  conexión en vivo; el modo offline no es obligatorio para la demo.
- **Formato de salida**: los datos capturados deben quedar en un formato limpio
  compatible con lo que espera Oracle My Inventory (artículo, cantidad, unidad).
  No se requiere integración real con el ERP, solo el formato correcto de salida.
- **Fuente de verdad**: el catálogo de productos, el histórico de existencias por
  bodega (derivados de `BODEGAS Y STOCK.xlsx`) y el recetario estándar
  (plato → ingredientes × cantidad por porción) son la fuente de verdad para
  validación de catálogo, unidades permitidas, detección de anomalías y cálculo
  de necesidades de pedido.
- **Casos de dominio que el sistema debe soportar**: conteos parciales y
  decimales (peso/volumen), combinaciones (p. ej. una caja y unidades sueltas),
  productos sin ID en el catálogo (fallback por nombre y/o código de barras),
  cantidades negativas como faltantes reales (no error de datos), preparaciones
  pesadas ("Portion" / sufijo "(PA)"), y cálculo de requisición de compra a
  partir de recetas estándar (cantidad de platos a preparar → ingredientes
  necesarios → comparación contra stock actual → faltante a pedir).
- **Recetario estándar (nuevo alcance)**: el sistema usa recetas estándar para
  traducir "cuántos platos se van a preparar" en "qué insumos y cuánto hace
  falta pedir", comparando el requerimiento calculado contra el stock actual.
  Los reportes de valor añadido incluyen pedido vs. usado, insumos
  subutilizados y sobrepedidos — estos dependen de que exista tanto el cálculo
  de pedido como el registro de consumo real.
- **Fuera de alcance explícito**: reemplazar el sistema actual de inventario,
  integración real con el ERP (My Inventory / Oracle), y compras a proveedores
  externos o pasarelas de pago (el sistema calcula y muestra qué hace falta
  pedir; no ejecuta la compra ni el pago).

## Flujo de Desarrollo

- El desarrollo sigue el flujo de Spec Kit: `/speckit.specify` →
  `/speckit.plan` → `/speckit.tasks` → `/speckit.implement`, usando esta
  constitución como filtro de validación (Constitution Check) en cada etapa.
- Dado el plazo de 5 días, las pruebas automatizadas se limitan a lo crítico
  para el dominio (validación de catálogo, unidades, anomalías y duplicados); no
  se exige TDD estricto ni cobertura exhaustiva, conforme al Principio VI.
- Toda funcionalidad nueva se contrasta primero contra los seis principios antes
  de implementarse; si contradice alguno, se ajusta el diseño o se documenta la
  excepción de forma explícita en `Complexity Tracking` del plan correspondiente.
- La priorización diaria favorece tener, lo antes posible, un flujo end-to-end
  demostrable (aunque incompleto) por encima de módulos aislados perfeccionados.

## Governance

Esta constitución prevalece sobre preferencias técnicas individuales y sobre
cualquier plan, especificación o tarea que la contradiga. Toda revisión de
spec/plan/tareas debe verificar cumplimiento de los seis principios antes de
aprobarse; las violaciones deben justificarse explícitamente en la sección
`Complexity Tracking` del plan o resolverse rediseñando el enfoque.

**Enmiendas**: requieren aprobación explícita del usuario dueño del producto. Se
documentan en este archivo con nuevo número de versión, fecha de enmienda, y un
Sync Impact Report que liste los principios afectados y las plantillas que
requieren propagación.

**Versionado semántico**:
- MAJOR: eliminación o redefinición incompatible de un principio existente.
- MINOR: adición de un principio o sección nueva, o expansión material de guía
  existente.
- PATCH: aclaraciones de redacción, correcciones tipográficas o refinamientos no
  semánticos.

**Version**: 1.2.0 | **Ratified**: 2026-07-23 | **Last Amended**: 2026-07-23
