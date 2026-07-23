# Reto Hotelería — Captura inteligente en la toma de inventarios
### Hackathon Colsubsidio x 30X — Resumen de contexto para desarrollo

---

## 1. El problema en una frase

Cada fin de mes, el equipo de costos hace la toma física de inventario **bodega por bodega, producto por producto, anotando en papel**. Ese papel viaja a otra persona que lo **digita en el ERP**, y otra más lo revisa. El error nace en ese paso manual: alguien cuenta "9 cajas" y termina registrado como "90"; una caligrafía difícil se lee mal; gramos se confunden con kilos. Al final el inventario físico no cuadra con el del sistema.

> **Misión:** quitarle fricción y error a la toma física para que lo contado entre **limpio al sistema desde la primera vez**.

---

## 2. Proceso actual (según el diagrama del equipo)

```
Fin de mes (cierre) → Equipo de costos va a la bodega → Selecciona bodega (Hotel/Parque)
→ Cuenta física cada referencia → Anota en papel (Producto, Cantidad, Unidad)
→ ¿Quedan productos por contar?
     Sí → cuenta siguiente referencia → anota → (loop)
     No → finaliza conteo → entrega hojas en papel a otra persona → digitación manual en el ERP
```

**Puntos de dolor claros:** el bucle manual de anotar referencia por referencia, y la doble/triple manipulación (contar → escribir → digitar → revisar). Ahí es donde entra la solución.

---

## 3. Qué tendría que lograr una buena solución (criterios de éxito)

1. **Captura más natural.** Reemplaza o complementa "papel + digitar" con voz, conversación o algo igual de rápido pero con menos error.
2. **Cero ambigüedad.** Reconoce productos, cantidades y unidades sin confundir "cinco kilos" con "cinco gramos".
3. **Detecta anomalías antes de guardar.** Si la bodega normalmente tiene 9 cajas y hoy alguien reporta 90, **pregunta antes de dejarlo pasar** (validación contra histórico/patrón).
4. **Se apoya en el catálogo existente** para validar cada conteo en tiempo real.
5. **(Suma puntos) Reportes útiles:** qué se contó vs. qué decía el sistema, dónde hay diferencias, dónde se repiten los descuadres, insumos subutilizados, sobrepedidos.

> **El canal es libre:** WhatsApp, app móvil, widget web, o algo que no se les ocurrió. Lo que se evalúa es **tu forma de resolverlo.**

---

## 4. Restricciones y aclaraciones del cliente (¡críticas para el diseño!)

| Tema | Restricción / dato | Implicación de diseño |
|---|---|---|
| **ERP actual** | El sistema de inventario es **My Inventory de Oracle**. | El endpoint es "info limpia lista para el ERP". No hay que integrarlo de verdad, pero el output debe tener el formato que Oracle espera (código, cantidad, unidad). |
| **Dispositivos** | Los trabajadores **NO pueden usar su teléfono personal** (política de empresa), pero **sí tablets de la empresa**. | Diseñar para **tablet corporativa**, no para app en móvil personal. WhatsApp en teléfono personal queda descartado; valorar app/web en tablet. |
| **Conectividad** | **Hay internet en todas las bodegas.** | Se puede depender de conexión en vivo (validación en tiempo real contra catálogo). No es obligatorio modo offline, aunque suma robustez. |
| **Conteos parciales** | Se permite contar en fracciones: "medio kilo", "una caja y tres unidades sueltas". | El parser debe entender **decimales y combinaciones** (caja + unidades sueltas → convertir a unidad base). Los datos ya traen decimales (ver §6). |
| **Validación doble** | El cliente menciona "validación doble". | Confirmación de dos pasos antes de guardar: (1) el sistema repite/confirma lo capturado, (2) alerta de anomalía contra histórico si el valor es atípico. |
| **Códigos de barras** | Los productos tienen **código de barras codificado**, pero **no todos tienen ID** en el Excel (faltantes). | Soportar **escaneo de código de barras** en la tablet como vía rápida de identificación, con fallback por nombre para los que no tienen ID. |
| **Números negativos** | En el Excel, los negativos = **unidades faltantes**. | No son errores de datos; representan faltantes/descuadres reales. Útiles para la lógica de anomalías y reportes. |
| **Materia prima transformada** | Se inventaría materia prima **y también producto transformado** (porción de arroz, ajiaco, sancocho, salsa, etc.), que **se pesa** para inventariar. | El catálogo incluye "porciones" y preparaciones. La unidad **Portion** existe en los datos (ver §6). La captura debe manejar tanto insumos crudos como preparaciones pesadas. |

---

## 5. Qué NO toca este reto (fuera de alcance)

- Reemplazar el sistema actual de inventario.
- Integración real con el ERP (My Inventory / Oracle).
- Compras a proveedores externos o pasarelas de pago.
- Pedidos de cocina, recetas o menús.

---

## 6. Los datos reales — `BODEGAS Y STOCK.xlsx`

El archivo es el insumo del reto: inventario de la unidad de hotelería más grande + el DIB (más referencias). Es **el mismo formato que el personal digita a mano**.

### Estructura de cada registro
`CANTIDAD` (correlativo) · **`Nr.Artículo`** (ID / código) · **`Artículo`** (nombre) · **`Unidad`** (de medida) · **`SD`** (stock disponible al corte)

### Hoja de bodegas
- **48 bodegas** listadas en `BODEGAS DISPONIBLES` (almacenes, cafeterías, cocinas, kioscos, autoservicios, enfermería, zoológico, etc.). Nota: hay nombres duplicados en la lista original (p. ej. "cafeteria acuario suministros").

### Hojas de stock (8 hojas) — **~1.405 referencias en total**

| Hoja | Referencias | Sin ID | Negativos (faltantes) | Con decimales |
|---|---:|---:|---:|---:|
| STOCK ALMACEN SUMINISTROS | 296 | 6 | 1 | 0 |
| STOCK ALMACEN AYB | 270 | 79 | 11 | 78 |
| STOCK RESTAURANTE FUENTES AYB | 344 | 112 | 46 | 193 |
| STOCK RESTAURANTE FUENTES SUMIN | 133 | 2 | 2 | 6 |
| STOCK KIOSCO TAQUILLA AYB | 58 | 21 | 6 | 14 |
| STOCK KIOSCO PISCIGIROS AYB | 56 | 21 | 13 | 11 |
| ZOOLOGICO | 55 | 5 | 0 | 23 |
| ZOOLOGICO SUMINISTROS | 193 | 6 | 0 | 0 |

Se distinguen dos grandes familias de hoja: **AYB** (alimentos y bebidas / materia prima, con muchos decimales y unidades de peso/volumen) y **SUMINISTROS** (utensilios, insumos, desechables, casi todo en `Unidad`).

### Unidades de medida presentes
`Unidad` · `Kilogram` · `Liter` · **`Portion`** ← esta última confirma el producto transformado que se pesa (porciones y preparaciones).

**Ejemplos de `Portion` / transformados:** "PORCION DE CADERA X 100 GRS", "PORCION FILETE PECHUGA X 230 GRS", "RECORTE DE PUNTA DE ANCA", "GUISO CRIOLLO PISCILAGO", "FONDO DE POLLO PISCILAGO", "GUACAMOLE PISCILAGO", "DULCE DE MORA PISCILAGO". Muchas llevan el sufijo **(PA)**.

**Ejemplos de negativos (faltantes):** "AJI CASERO PISCILAGO -2690", "CERVEZA HEINEKEN CERO -168", "GUISO CRIOLLO -3090.5", "AJO -5".

### Observaciones de calidad de datos (relevantes para el parser)
- **IDs faltantes:** cientos de artículos sin `Nr.Artículo` (sobre todo preparaciones internas (PA) y algunos crudos). El sistema no puede depender solo del ID → **buscar también por nombre**.
- **Decimales frecuentes** en AYB (peso/volumen): el conteo por peso es la norma, no la excepción.
- **Nombres con inconsistencias:** espacios/caracteres invisibles al inicio (p. ej. `\xa0`), mayúsculas, duplicados → normalizar texto para el matching.
- **Mismo artículo en varias bodegas** con distinto ID/cantidad → el matching es por (bodega + artículo).

---

## 7. Ideas de arquitectura que se derivan del contexto

Esto **no es prescripción**, solo lo que el contexto sugiere:

- **Frontend en tablet corporativa** (no móvil personal): captura por **voz + escaneo de código de barras**, con confirmación en pantalla.
- **Capa de NLU/parsing** que entienda cantidades naturales, fracciones y combinaciones ("una caja y tres unidades sueltas") y las normalice a la unidad base del catálogo.
- **Validación en tiempo real** contra el catálogo (nombre/ID/código de barras) + **motor de anomalías** que compara contra el histórico de esa bodega y pide confirmación en valores atípicos (la "validación doble").
- **Manejo explícito de faltantes (negativos)** y de **preparaciones pesadas (Portion / PA)**.
- **Salida estructurada** lista para cargar a My Inventory (Oracle): artículo, cantidad, unidad — limpia y confiable.
- **(Bonus) Reportes:** contado vs. sistema, descuadres recurrentes, subutilizados, sobrepedidos.

---

### Archivos fuente
- `Contexto.txt` — enunciado del problema y criterios.
- `Cómo usar los recursos del reto Hotelería.docx` — cómo interpretar los datos.
- `BODEGAS Y STOCK.xlsx` — inventario real (8 hojas de stock + lista de bodegas).
