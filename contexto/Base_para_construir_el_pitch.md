# Base de información para construir el pitch

Este documento reúne la información que debe existir antes de escribir el guion o diseñar las diapositivas del pitch. No es todavía el pitch final: es la base de evidencia, decisiones y preguntas que permitirá construir una presentación clara, demostrable y alineada con el reto.

## Decisión principal

El pitch debe demostrar cinco cosas:

1. existe un problema operativo real y entendemos dónde nace;
2. la solución se comprende en menos de treinta segundos;
3. el prototipo resuelve el momento crítico mediante una demostración visible;
4. el impacto puede medirse sin inventar cifras;
5. la propuesta puede evolucionar hacia una implementación real en Colsubsidio.

> La presentación no debe vender una aplicación genérica de inventario. Debe demostrar cómo se intercepta un error antes de que contamine el ERP.

## Lo que enseña la investigación sobre un buen pitch

### Claridad antes que grandilocuencia

Y Combinator recomienda comenzar explicando directamente qué hace el producto y para quién, con lenguaje concreto y sin retrasar la solución detrás de una introducción extensa. También recomienda que cada diapositiva tenga una sola idea principal y muy poco texto.

**Aplicación al proyecto:** evitar expresiones genéricas como “plataforma disruptiva impulsada por IA”. Es más claro decir:

> Ayudamos al operario de bodega a registrar el inventario directamente y a corregir cantidades improbables antes de enviarlas al ERP.

### La demostración es la parte central

Devpost recomienda establecer el problema rápidamente, mostrar el proyecto funcionando y cerrar con el impacto potencial. La demostración debe resolver de forma visible el mismo problema presentado al inicio y omitir pasos rutinarios que consumen tiempo.

**Aplicación al proyecto:** la mayor parte del pitch debe mostrar el caso `9 → 90`, la alerta explicable y la corrección antes del ERP.

### El pitch debe responder a los criterios de evaluación

Devpost señala que una solución puede perder fuerza si no demuestra explícitamente cómo responde a los criterios del hackathon. Entre los criterios frecuentes aparecen implementación, facilidad de uso, calidad de la demostración, impacto, innovación y diseño.

**Aplicación al proyecto:** cada afirmación importante debe asociarse con una evidencia visible, una medición o una decisión de diseño.

### La historia precede a las diapositivas

Y Combinator recomienda construir primero la historia y después usar las diapositivas para apoyarla. La audiencia no puede leer una diapositiva compleja y escuchar al presentador al mismo tiempo.

**Aplicación al proyecto:** primero se define qué debe recordar el jurado; después se decide qué imagen, dato o pantalla acompaña cada momento.

### El problema, la solución y el “por qué ahora” deben ser concretos

La guía de Sequoia propone partir del propósito, el problema actual, la solución, la oportunidad, las alternativas, el equipo y la visión. Para una hackathon, esa estructura debe adaptarse: la demostración y el cumplimiento del reto tienen mayor peso que un análisis extenso de mercado o modelo de negocio.

## Contexto competitivo de esta hackathon

La página oficial del evento establece que:

- existen cuatro retos diferentes;
- hay un único podio para todas las propuestas;
- los jurados provienen de áreas de innovación, negocio y tecnología;
- las soluciones ganadoras pasan a evaluación con el equipo de producto de Colsubsidio;
- el primer puesto incluye una oportunidad de implementación con Colsubsidio.

### Consecuencias para el pitch

1. Debe entenderlo una persona que no trabaja en hotelería ni inventarios.
2. Debe demostrar impacto operativo, no solamente calidad técnica.
3. Debe mostrar que el equipo entiende las limitaciones de los datos.
4. Debe transmitir que la solución puede evolucionar más allá del prototipo.
5. Debe diferenciarse de las propuestas de los otros tres retos, no solo de otras soluciones de inventario.

## Tesis que debe sostener el pitch

### Problema

El error no nace en el ERP. Nace cuando una persona cuenta en bodega, registra en papel y otra persona transcribe posteriormente la información.

### Usuario

El usuario principal es el operario responsable de realizar la toma física de inventario en una bodega de hotel o parque.

### Momento crítico

El momento de mayor valor ocurre después de ingresar la cantidad y antes de confirmarla.

### Solución

Una web táctil guía la captura, restringe productos y unidades según el stock activo, detecta diferencias improbables y permite corregir o confirmar conscientemente una excepción.

### Diferencial

La solución no se limita a digitalizar el formulario. **Evita que un dato dudoso llegue al ERP sin revisión.**

### Resultado

Conteos capturados una sola vez, con menor ambigüedad y con contexto suficiente para revisión o exportación.

## Información que ya está disponible

| Tema | Información disponible | Fuente |
|---|---|---|
| Problema | Papel, transcripción y revisión posterior introducen errores | Contexto oficial del reto |
| Error representativo | Una cantidad `9` puede terminar registrada como `90` | Contexto oficial del reto |
| Usuario | Operario que realiza la toma física en bodega | Contexto oficial del reto |
| Frecuencia | La toma se realiza al cierre de cada mes | Contexto oficial del reto |
| Límite del producto | La solución no reemplaza ni integra realmente el ERP | Contexto oficial del reto |
| Propuesta de valor | Capa de captura inteligente previa al ERP | Documento de alineación |
| Flujo | Bodega → stock → producto → cantidad → validación → confirmación | Documento de alineación |
| Bodegas disponibles | 48 registros | Archivo de inventarios |
| Fuentes de stock | Ocho hojas de stock | Archivo de inventarios |
| Registros de stock | 1.407 filas reales de productos y saldos | Auditoría del archivo |
| Productos compartidos | 342 nombres aparecen en más de un stock | Auditoría del archivo |
| Identificadores débiles | `Nr.Artículo = 150` se reutiliza en numerosos productos | Auditoría del archivo |
| Limitación de contexto | No existe un mapeo verificable entre bodega física y fuente de stock | Auditoría del archivo |
| Caso de demostración | Registrar `90`, detectar diferencia y corregir a `9` | Documento de alineación |

## Información crítica que todavía falta

Estas respuestas deben obtenerse antes de escribir el pitch definitivo.

### Reglas de la presentación

| Pregunta | Prioridad | Por qué importa |
|---|---|---|
| ¿Cuánto dura exactamente el pitch? | Crítica | Define profundidad, número de ideas y duración de la demo |
| ¿Existe ronda de preguntas? | Crítica | Determina qué información puede dejarse para la defensa |
| ¿Cuáles son los criterios y pesos oficiales? | Crítica | Permite asignar evidencia a cada criterio |
| ¿La demo debe ser en vivo, grabada o ambas? | Crítica | Define el plan técnico y de contingencia |
| ¿Existe un límite de diapositivas o formato obligatorio? | Alta | Evita incumplir requisitos |

La información pública consultada no presenta todavía una duración ni una rúbrica detallada. No deben asumirse.

### Línea base operativa

| Información requerida | Uso en el pitch |
|---|---|
| Tiempo actual para contar un producto | Comparar velocidad antes y después |
| Cantidad promedio de productos por bodega | Dimensionar el trabajo total |
| Cantidad de bodegas contadas cada mes | Dimensionar alcance operativo |
| Personas involucradas en conteo, digitación y revisión | Mostrar duplicación de esfuerzo |
| Errores o ajustes promedio por cierre | Medir el problema real |
| Tiempo dedicado a corregir descuadres | Convertir errores en impacto operativo |
| Retraso que producen los descuadres | Explicar la consecuencia para el negocio |
| Tipos de errores más frecuentes | Priorizar casos de validación |

Sin esta información se puede contar una historia cualitativa, pero no afirmar ahorro económico o porcentajes de mejora.

### Información de producto y datos

| Pregunta | Uso |
|---|---|
| ¿Qué representa exactamente `SD`? | Explicar correctamente la referencia usada |
| ¿Existe histórico por bodega y producto? | Sustentar alertas de comportamiento |
| ¿Existe un mapeo oficial entre bodega y stock? | Simplificar el flujo y evitar selección manual |
| ¿Qué formato necesita el ERP para recibir los conteos? | Demostrar continuidad del proceso |
| ¿Qué referencias tienen código de barras utilizable? | Sustentar el escaneo como alternativa |
| ¿Cuál es la conectividad real en las bodegas? | Defender web, operación offline o sincronización |
| ¿Qué información del operario debe quedar trazada? | Explicar responsabilidad y auditoría |

### Evidencia del prototipo

| Evidencia | Estado que debe alcanzarse |
|---|---|
| Flujo principal navegable | Funciona de principio a fin |
| Caso `9 → 90` | Produce una alerta clara |
| Corrección | Guarda el valor corregido |
| Confirmación de excepción | Guarda la decisión sin repetir pasos |
| Conteos confirmados | Regresan al catálogo del mismo stock |
| Cambio de contexto | No altera conteos anteriores |
| Resumen de sesión | Muestra contados, pendientes, alertas y correcciones |
| Contingencia de demo | Existe video o capturas si falla la aplicación |

## Métricas que deben medirse

No se deben inventar porcentajes. El equipo debe ejecutar pruebas breves y registrar resultados.

### Velocidad

- segundos por producto;
- número de interacciones por conteo;
- duración de una sesión de prueba;
- tiempo eliminado de transcripción.

### Calidad

- conteos válidos al primer intento;
- errores deliberados detectados;
- alertas corregidas;
- excepciones confirmadas;
- falsas alertas;
- productos duplicados u omitidos.

### Trazabilidad

- conteos con bodega y stock identificados;
- excepciones con motivo visible;
- productos pendientes al cierre;
- registros preparados para exportación.

### Fórmulas de referencia

```text
Tiempo ahorrado por sesión =
(tiempo manual por producto − tiempo con la solución)
× productos contados
```

```text
Tasa de detección =
errores de prueba detectados
÷ errores de prueba introducidos
```

```text
Precisión de alertas =
alertas realmente justificadas
÷ total de alertas generadas
```

Estas fórmulas permiten construir evidencia sin prometer resultados que todavía no fueron medidos.

## Demostración mínima que debe soportar el pitch

La demo debe concentrarse en una sola historia:

1. seleccionar una bodega física;
2. confirmar el stock que se va a contar;
3. buscar `Tomate chonto`;
4. confirmar referencia y unidad;
5. ingresar `90` cuando la referencia disponible es cercana a `9`;
6. mostrar una alerta que explique el posible cero adicional;
7. corregir el valor;
8. confirmar el conteo;
9. mostrar en el resumen que el error fue interceptado.

### Lo que no debe mostrarse

- inicio de sesión o creación de usuarios;
- navegación por todas las pantallas;
- configuración técnica;
- catálogos completos;
- reglas que no participan en la historia;
- características futuras que todavía no funcionan.

## Distribución proporcional del pitch

Mientras no se conozca la duración oficial, la presentación puede planificarse por proporciones:

| Sección | Proporción aproximada | Objetivo |
|---|---:|---|
| Apertura y problema | 15% | Hacer visible el costo humano del proceso manual |
| Solución e insight | 15% | Explicar qué cambia y por qué es diferente |
| Demostración | 45% | Probar que el flujo crítico funciona |
| Evidencia e impacto | 15% | Mostrar resultados y viabilidad |
| Cierre y visión | 10% | Dejar una idea memorable |

La distribución debe ajustarse cuando se conozca el tiempo real.

## Mensajes que deben poder formularse

Antes de diseñar las diapositivas, el equipo debe completar estas frases:

### Descripción en una frase

```text
Ayudamos a ____________________
a _____________________________
evitando ______________________.
```

### Problema

```text
Hoy ___________________________,
lo que provoca _________________.
```

### Insight

```text
El ERP no es el problema.
El error nace cuando ___________.
```

### Diferencial

```text
No solo digitalizamos __________.
Antes de guardar, ______________.
```

### Impacto demostrado

```text
En nuestra prueba, logramos _____
frente a _______________________.
```

### Cierre

```text
Queremos que cada dato llegue al ERP
__________________________________.
```

## Mapa de evidencia por criterio

| Criterio probable | Mensaje | Evidencia necesaria |
|---|---|---|
| Relevancia | Resuelve el punto donde nace el error | Flujo actual y testimonio o dato operativo |
| Innovación | Previene errores, no solo digitaliza papel | Caso de anomalía explicable |
| Facilidad de uso | Reduce decisiones repetitivas | Demo táctil y tiempo por producto |
| Implementación | Se apoya en catálogo y ERP existentes | Límite claro y continuidad de exportación |
| Impacto | Reduce transcripción y corrección | Medición antes/después |
| Calidad técnica | Controla contexto, unidad y excepciones | Demo estable y explicación breve |
| Escalabilidad | Puede repetirse en múltiples bodegas | Catálogo filtrado y sesión contextual |

Este mapa es provisional hasta recibir la rúbrica oficial.

## Preguntas que probablemente hará el jurado

### Problema e impacto

- ¿Cuánto tiempo o dinero ahorra realmente?
- ¿Cuántos errores ocurren actualmente?
- ¿Por qué este problema merece prioridad?

### Producto

- ¿Por qué una web táctil y no voz o WhatsApp?
- ¿Cómo sabe la aplicación qué productos pertenecen al stock?
- ¿Qué ocurre si dos productos tienen el mismo nombre?
- ¿Qué pasa si no hay conexión?

### Inteligencia y validación

- ¿Dónde está la inteligencia de la solución?
- ¿Cómo evitan falsas alertas?
- ¿Qué ocurre cuando `SD` es negativo o no es confiable?
- ¿El sistema corrige cantidades automáticamente?

### Implementación

- ¿Cómo se conectaría con el ERP?
- ¿Qué necesita Colsubsidio para probarlo?
- ¿Cómo protegen y auditan los datos?
- ¿Cuál sería el siguiente paso después de la hackathon?

El equipo debe preparar respuestas breves, honestas y coherentes con el documento de alineación.

## Errores que debe evitar el pitch

- tardar demasiado en explicar qué hace la solución;
- utilizar “IA” como argumento sin demostrar valor;
- afirmar métricas que no fueron medidas;
- llamar histórico al valor `SD`;
- presentar el prototipo como reemplazo del ERP;
- esconder las limitaciones del archivo fuente;
- mostrar demasiadas funcionalidades;
- dedicar más tiempo a arquitectura que al usuario;
- leer diapositivas llenas de texto;
- terminar sin una idea clara para recordar.

## Lista de preparación

### Información

- [ ] Duración y formato oficial confirmados.
- [ ] Rúbrica y pesos confirmados.
- [ ] Línea base operativa validada.
- [ ] Significado de `SD` confirmado.
- [ ] Datos que pueden presentarse públicamente autorizados.

### Evidencia

- [ ] Flujo crítico estable.
- [ ] Caso `9 → 90` probado.
- [ ] Medición de tiempo antes/después.
- [ ] Resumen de sesión disponible.
- [ ] Video o capturas de contingencia preparados.

### Mensaje

- [ ] La solución se explica en una frase.
- [ ] El problema se explica sin jerga.
- [ ] El diferencial se entiende sin mencionar tecnología.
- [ ] Cada promesa tiene evidencia.
- [ ] El cierre expresa impacto y siguiente paso.

### Equipo

- [ ] Responsable de apertura.
- [ ] Responsable de demostración.
- [ ] Responsable de cierre.
- [ ] Responsable de operar la contingencia.
- [ ] Responsables de responder producto, negocio y tecnología.

## Información que debe quedar fuera de la presentación principal

Puede prepararse para preguntas, pero no debe dominar el pitch:

- detalle completo de reglas de validación;
- estructura interna de datos;
- limpieza exhaustiva del Excel;
- arquitectura detallada;
- listado completo de pantallas;
- casos extremos secundarios;
- funcionalidades futuras sin evidencia.

## Fuentes de investigación

- [Hackathon Colsubsidio × 30X — página oficial](https://innovacion.colsubsidio.com/)
- [Devpost — How to present a successful hackathon demo](https://info.devpost.com/blog/how-to-present-a-successful-hackathon-demo)
- [Devpost — Understanding hackathon submission and judging criteria](https://info.devpost.com/blog/understanding-hackathon-submission-and-judging-criteria)
- [Y Combinator — A Guide to Demo Day Presentations](https://www.ycombinator.com/blog/guide-to-demo-day-pitches/)
- [Y Combinator — How to Pitch Your Company](https://www.ycombinator.com/blog/how-to-pitch-your-company)
- [Sequoia Capital — Writing a Business Plan](https://sequoiacap.com/article/writing-a-business-plan/)

## Próximo paso

Completar primero los datos críticos faltantes y ejecutar una prueba medible del flujo. Con esa evidencia podrá escribirse el guion del pitch y, solo después, diseñar las diapositivas.
