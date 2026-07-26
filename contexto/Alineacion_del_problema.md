# Alineación del problema — Captura inteligente de inventarios

Este documento establece las bases conceptuales de la solución para el reto de Hotelería. Su propósito es mantener una comprensión compartida del problema, el alcance, la experiencia y las reglas de negocio antes de decidir detalles de implementación.

## Decisión principal

La solución funciona como una **capa de captura y validación previa al ERP**. No reemplaza el sistema existente: mejora el punto donde hoy se originan los errores.

Durante una sesión se deben mantener separados tres conceptos:

| Concepto | Significado |
|---|---|
| **Bodega física** | Lugar donde el operario realiza el conteo |
| **Stock a contar** | Fuente que aporta el catálogo, las unidades y los saldos de referencia |
| **Producto** | Referencia específica cuya cantidad física se está registrando |

> El nombre y la referencia confirman la identidad del producto. El stock al que pertenece el conteo lo determina el contexto de la sesión, no el operario leyendo el código en cada registro.

## Propuesta de valor

> **Una capa de captura inteligente que transforma conteos manuales en datos confiables para el ERP.**

La solución elimina la transcripción posterior, guía al operario, valida el dato antes de guardarlo y conserva el contexto necesario para que el resultado sea revisable y trazable.

## Problema central

Cada fin de mes, una persona cuenta productos en bodega y registra el resultado en papel. Después, otra persona transcribe esa información al sistema y una tercera la revisa.

Esa transferencia manual introduce errores como:

- registrar `90` cuando se contaron `9`;
- confundir gramos, kilogramos, litros o unidades;
- seleccionar un producto diferente;
- duplicar u omitir referencias;
- asociar un conteo con el contexto equivocado.

El ERP ya resuelve inventario, bodegas y costos. La oportunidad está en mejorar **cómo entra la información**, para que el dato se capture una sola vez y se valide antes de llegar al sistema.

## Alcance conceptual

### Incluido

- establecer la bodega física y el stock que se va a contar;
- buscar, seleccionar o escanear un producto;
- mostrar su referencia y unidad permitida;
- capturar la cantidad con baja fricción;
- detectar errores y diferencias inusuales antes de guardar;
- permitir corrección o confirmación consciente de una excepción;
- producir conteos trazables y listos para ser revisados o exportados.

### Fuera de alcance

- reemplazar el ERP;
- realizar una integración productiva con el ERP;
- gestionar compras, proveedores o pagos;
- gestionar pedidos de cocina, recetas o menús;
- modificar el catálogo maestro desde la interfaz de conteo;
- afirmar comportamientos históricos cuando todavía no existe evidencia suficiente.

## Evidencia disponible

El archivo `BODEGAS Y STOCK.xlsx` contiene:

- una lista de 48 bodegas físicas;
- ocho hojas que representan fuentes de stock;
- productos con nombre, referencia, unidad y valor `SD`;
- productos compartidos por varias fuentes de stock;
- datos de origen que requieren limpieza y validación.

### Hallazgos relevantes

- El archivo no contiene una relación confiable entre las 48 bodegas físicas y las ocho fuentes de stock.
- Hay 342 nombres de productos que aparecen en más de una fuente de stock.
- No hay nombres de productos repetidos dentro de una misma fuente después de normalizar espacios y escritura.
- Los productos compartidos entre fuentes mantienen la misma referencia y unidad.
- El valor `Nr.Artículo = 150` se reutiliza en numerosos productos diferentes y no puede tratarse como un identificador único.
- Existen valores `SD` negativos y filas técnicas de exportación que no deben interpretarse como productos válidos.

### Consecuencia conceptual

El mismo producto puede existir en varios stocks sin convertirse en productos distintos. Por ejemplo, `TOMATE CHONTO` puede aparecer en varias fuentes con la misma referencia y unidad, pero con un saldo diferente.

Por eso:

1. la sesión establece primero la bodega física y el stock a contar;
2. el stock activo filtra los productos disponibles;
3. la referencia sirve como confirmación secundaria de identidad;
4. el saldo usado para validar debe provenir exclusivamente del stock activo.

## Resultado que buscamos

Una **web táctil de captura guiada**, utilizable con poca capacitación y diseñada para condiciones reales de bodega: ruido, interrupciones, operación de pie y posible uso de guantes.

La experiencia debe:

1. presentar una decisión principal por pantalla;
2. mantener visibles la bodega y el stock activos;
3. identificar producto, referencia y unidad sin ambigüedad;
4. reducir escritura y navegación innecesarias;
5. validar antes de guardar;
6. explicar cualquier alerta y ofrecer una acción clara;
7. conservar la trazabilidad del contexto original.

> La voz o el escaneo pueden complementar el flujo, pero el camino principal debe seguir siendo visual, táctil y confiable en ambientes ruidosos.

## Flujo principal

```text
Bodega física
→ stock a contar
→ producto
→ cantidad
→ validación
→ confirmación
→ siguiente producto
```

La unidad no constituye un paso independiente. Proviene del catálogo y se muestra junto al campo de cantidad.

| Paso | Usuario | Sistema |
|---|---|---|
| Bodega física | Indica dónde realizará el conteo | Mantiene la ubicación como contexto de la sesión |
| Stock a contar | Selecciona la fuente que corresponde al trabajo actual | Carga su catálogo, unidades y saldos de referencia |
| Producto | Busca, escanea o selecciona una referencia | Muestra únicamente productos del stock activo |
| Cantidad | Ingresa el valor contado | Presenta la unidad correcta y controla el formato |
| Validación | Revisa una alerta cuando sea necesario | Verifica identidad, duplicados y coherencia del valor |
| Confirmación | Corrige o confirma el conteo | Conserva el resultado con su contexto original |

## Sesión de conteo

La bodega física y el stock se seleccionan una vez al iniciar la sesión. Ambos deben permanecer visibles durante el conteo.

```text
Bodega: Restaurante Fuentes
Stock activo: Restaurante Fuentes AyB
```

### Selección inicial

```text
[ ¿En qué bodega estás contando? ]
[ Restaurantes y autoservicios ] [ Kioscos y móviles ]
[ Tiendas y cafeterías          ] [ Almacenes y suministros ]

[ ¿Qué stock vas a contar? ]
[ Almacén suministros ] [ Almacén AyB ] [ Restaurante Fuentes AyB ]
[ Restaurante Fuentes suministros ] [ Kiosco Taquilla AyB ] [ Zoológico ]

[ Iniciar conteo ]
```

Antes de comenzar, la interfaz debe presentar una confirmación breve:

```text
Vas a contar:

Bodega: Restaurante Fuentes
Stock: Restaurante Fuentes AyB

[ Cambiar ] [ Confirmar ]
```

### Reglas de contexto

| Situación | Comportamiento |
|---|---|
| Inicio de jornada | Solicitar la bodega física una sola vez |
| Selección de stock | Solicitar el stock antes de mostrar productos |
| Conteo normal | Mantener bodega y stock visibles; repetir solo producto, cantidad y confirmación |
| Cambio de bodega | Confirmar el cambio y conservar los registros anteriores con su contexto original |
| Cambio de stock | Advertir que cambiará el catálogo y conservar los registros ya confirmados |
| Conteo sin confirmar | Solicitar confirmación antes de descartarlo |
| Mapeo oficial disponible | Seleccionar el stock automáticamente y evitar una decisión manual innecesaria |

Mientras no exista un mapeo confiable entre bodega y stock, ambos deben elegirse por separado. Cuando ese mapeo exista, el stock seguirá formando parte del contexto, pero podrá resolverse automáticamente.

## Selección segura de producto

El catálogo debe estar filtrado por el stock activo. El operario no debe descubrir el origen del stock leyendo la referencia.

### Tarjeta de producto

```text
Tomate chonto
Ref. 5154 · Kilogram
```

La jerarquía visual debe ser:

1. nombre del producto;
2. unidad permitida;
3. referencia como confirmación secundaria;
4. información adicional solo cuando ayude a distinguir o validar.

### Reglas de selección

| Elemento | Decisión |
|---|---|
| Catálogo | Mostrar únicamente productos del stock activo |
| Búsqueda | Permitir nombre, palabras relacionadas o referencia |
| Tarjeta | Mostrar nombre, referencia corta y unidad |
| Escaneo | Usarlo como atajo cuando exista un código reconocible |
| Confirmación | Mostrar la identidad completa antes de capturar la cantidad |
| Progreso | Diferenciar productos contados, pendientes y actualizados |
| Código `150` | No utilizarlo como identidad única ni como principal elemento de desambiguación |

### Nombres iguales

El archivo actual no contiene nombres duplicados dentro de una misma fuente de stock. Si en el futuro aparecen, la interfaz debe diferenciarlos mediante referencia, unidad, presentación o categoría.

El saldo disponible no debe utilizarse para distinguir productos, porque cambia con el tiempo.

## Velocidad y memoria muscular

Después de configurar la sesión, el ciclo repetitivo debe ser siempre:

```text
Producto → cantidad → validación → confirmación → siguiente producto
```

Mantener el mismo orden, posición de acciones y retroalimentación reduce la carga cognitiva. La alerta aparece únicamente cuando el dato requiere atención adicional.

## Principios de interacción

| Restricción de bodega | Decisión de diseño |
|---|---|
| Ruido y conversaciones simultáneas | Flujo visual y táctil; no depender de voz |
| Guantes y movilidad | Botones grandes y separación amplia |
| Atención fragmentada | Una decisión principal por pantalla |
| Catálogo amplio | Búsqueda, frecuentes, categorías y escaneo |
| Riesgo de selección | Nombre, referencia y unidad siempre visibles |
| Riesgo de digitación | Teclado numérico controlado y confirmación visual |
| Operación repetitiva | Secuencia estable y regreso inmediato al catálogo |
| Cambio de contexto | Confirmación explícita y contexto persistente |

## Validación inteligente

La validación ocurre después de ingresar la cantidad y antes de confirmar. Debe explicar qué dato parece incorrecto, cuál es la referencia utilizada y qué puede hacer el operario.

### Qué significa `SD`

`SD` es un saldo de referencia perteneciente a la fuente de stock seleccionada. Puede orientar una alerta, pero:

- no demuestra que sea el saldo de la bodega física;
- no reemplaza un histórico real por bodega;
- no debe utilizarse si el dato de origen es inválido o negativo;
- no autoriza al sistema a corregir automáticamente la cantidad.

### Capas de validación

| Nivel | Regla conceptual | Resultado |
|---|---|---|
| Contexto | Deben existir bodega física y stock activos | No iniciar el conteo sin ambos |
| Identidad | El producto debe pertenecer al stock activo | Evitar mezclar catálogos |
| Unidad | La unidad proviene del catálogo | Mostrarla sin permitir cambios arbitrarios |
| Cantidad | Debe ser numérica y no negativa | Bloquear entradas imposibles |
| Duplicado | El producto ya fue confirmado en la sesión | Ofrecer corregir o registrar una actualización |
| Diferencia contextual | El conteo difiere materialmente del `SD` del stock activo | Solicitar revisión sin afirmar un patrón histórico |
| Calidad de fuente | El código o el `SD` no son confiables | Informar la limitación sin culpar al operario |
| Histórica | Existe evidencia suficiente por bodega y producto | Comparar contra el comportamiento local |

### Reglas iniciales

| ID | Tipo | Regla | Resultado |
|---|---|---|---|
| `CTX-01` | Bloqueante | Debe existir una bodega física activa | No iniciar sin ubicación |
| `CTX-02` | Bloqueante | Debe existir un stock activo | No mostrar productos sin fuente |
| `PRD-01` | Bloqueante | El producto debe pertenecer al stock activo | Evitar conteos contra otra fuente |
| `PRD-02` | Bloqueante | La unidad debe coincidir con el catálogo | Mostrar únicamente la unidad válida |
| `QTY-01` | Bloqueante | La cantidad debe ser numérica y mayor o igual a cero | Rechazar texto, vacío y negativos |
| `QTY-02` | Alerta | La cantidad es cero y el `SD` es positivo | Solicitar confirmación de agotado |
| `DUP-01` | Alerta | El producto ya fue confirmado | Corregir el registro o confirmar una actualización |
| `SRC-01` | Alerta de fuente | El código es reutilizado o el `SD` es negativo | Evitar validaciones engañosas |
| `ANM-01` | Alerta alta | El valor parece contener un cero adicional u omitido frente al `SD` positivo | Solicitar revisión y explicar la posible causa |
| `ANM-02` | Alerta media | Existe una diferencia material frente al `SD` positivo | Solicitar revisión sin bloquear automáticamente |
| `ANM-03` | Alerta histórica | Existe evidencia suficiente y el valor sale del comportamiento local | Mostrar el rango observado para esa bodega y producto |

### Precedencia y excepciones

1. El contexto, la identidad, la unidad y el formato se validan primero.
2. Si la fuente no es confiable, no se ejecutan alertas basadas en `SD`.
3. Una alerta nunca modifica automáticamente la cantidad.
4. El operario puede corregir o confirmar de todos modos.
5. Toda excepción conserva el contexto y la razón que originó la alerta.

## Contrato de una alerta

```text
⚠️ Revisa la cantidad

Registraste: 90 kg de tomate chonto
Referencia del stock Fuentes AyB: cerca de 9 kg

La cantidad es aproximadamente diez veces mayor.
¿Es posible que se haya agregado un cero?

[ Corregir cantidad ] [ Confirmar de todos modos ]
```

Una alerta debe mostrar siempre:

- el dato ingresado;
- el producto y su unidad;
- el stock del que proviene la referencia;
- la referencia concreta utilizada;
- la posible causa;
- dos acciones inequívocas.

## Diagrama conceptual

```mermaid
flowchart TD
    A([Inicio de jornada]) --> B[Elegir bodega física]
    B --> C[Elegir stock a contar]
    C --> D[Confirmar contexto de sesión]
    D --> E[Cargar productos del stock activo]
    E --> F[Buscar, escanear o seleccionar producto]
    F --> G[Confirmar nombre, referencia y unidad]
    G --> H[Ingresar cantidad]
    H --> I{¿El dato es válido y coherente?}

    I -- No --> J[Explicar alerta]
    J --> K{¿Corregir o confirmar excepción?}
    K -- Corregir --> H
    K -- Confirmar --> L[Guardar conteo con su contexto]
    I -- Sí --> L

    L --> E

    E -. Cambiar stock .-> C
    E -. Cambiar bodega .-> B
```

## Criterios de éxito

La solución debe demostrar que:

- reduce el tiempo medio por producto;
- evita la transcripción posterior;
- impide seleccionar productos fuera del stock activo;
- mantiene visibles nombre, referencia y unidad;
- detecta un error representativo como `9` → `90`;
- permite corregir o justificar una excepción;
- conserva bodega y stock en cada conteo;
- permite identificar productos contados y pendientes;
- genera información revisable antes de llegar al ERP.

### Evidencia para la demo

- tiempo promedio por producto;
- cantidad de errores interceptados;
- alertas corregidas frente a excepciones confirmadas;
- productos contados, pendientes y actualizados;
- ejemplo completo de un dato corregido antes de su exportación.

## Comparación con el reto

| Criterio | Respuesta de la solución | Estado |
|---|---|---|
| Reemplazar o complementar papel y digitación | Captura táctil directa durante el conteo | **Cumple** |
| Reconocer producto, cantidad y unidad | Catálogo filtrado, referencia visible y unidad controlada | **Cumple** |
| Detectar anomalías antes de guardar | Validaciones de contexto, identidad, cantidad y diferencia contra la referencia disponible | **Cumple en la demostración** |
| Utilizar el histórico por bodega | Requiere acumular o recibir evidencia histórica suficiente | **Parcial** |
| Generar reportes útiles | Resumen de conteos, diferencias, correcciones y excepciones | **Alcance mínimo recomendado** |
| Alimentar mejor al ERP | Registros revisados y trazables antes de exportar | **Cumple conceptualmente** |
| No reemplazar el ERP | La solución actúa como capa previa | **Cumple** |

## Posicionamiento para la demo

La demostración no debe presentarse como una aplicación genérica de inventario, sino como una **capa que intercepta el error en el momento en que nace**.

Historia recomendada:

1. el operario selecciona la bodega física;
2. confirma el stock que va a contar;
3. el sistema carga únicamente sus productos;
4. selecciona `Tomate chonto — Ref. 5154 — Kilogram`;
5. registra `90` cuando la referencia disponible es cercana a `9`;
6. la aplicación explica el posible cero adicional;
7. el operario corrige el dato;
8. el resultado muestra que el error fue interceptado antes del ERP.

## Límites explícitos

- No reemplazar el ERP.
- No realizar una integración productiva.
- No inventar una relación entre bodega y stock.
- No tratar `SD` como verdad absoluta de la bodega física.
- No tratar el código `150` como identificador único.
- No ocultar limitaciones de calidad del archivo fuente.
- No modificar automáticamente los conteos.
- No gestionar recetas, menús, compras o proveedores.

## Preguntas abiertas

- [x] El flujo principal elimina la transcripción posterior.
- [x] Bodega física y stock se mantienen como contextos separados.
- [x] El stock filtra los productos disponibles.
- [x] La referencia confirma el producto, pero no determina el stock.
- [x] La unidad se obtiene del catálogo y no requiere un paso independiente.
- [ ] ¿Qué evidencia cuantitativa se utilizará para demostrar ahorro de tiempo?
- [ ] ¿Qué resumen mínimo se mostrará al cerrar una sesión?

## Próximo paso

Validar en el prototipo la secuencia mínima:

```text
Bodega física
→ stock a contar
→ producto
→ cantidad
→ validación
→ confirmación
→ siguiente producto
```
