# Prototipo web — Conteo operativo

## Propósito

Probar una captura de inventario rápida y legible bajo presión. El prototipo no busca una interfaz decorativa: debe permitir que una persona con guantes, ruido e interrupciones vea mucha información y tome una decisión segura por vez.

## Estructura visible permanente

La pantalla no muestra un título de producto, marca ni encabezado promocional. Solo mantiene una barra de contexto con los datos que el operario necesita durante todo el conteo:

```text
[ BODEGA: nombre de la bodega física ] [ INVENTARIO BASE: fuente seleccionada ] [ N CONTEOS CONFIRMADOS ]
```

- **Bodega:** indica dónde se hizo el conteo.
- **Inventario base:** indica qué fuente del JSON cargó las referencias.
- **Conteos confirmados:** evita perder el estado de la sesión.

## Diseño operativo

| Necesidad | Decisión |
|---|---|
| Ver más información | Filas de referencia de ancho completo: artículo, código, unidad, `SD` de referencia y estado de conteo visibles simultáneamente. |
| Guantes y estrés | Botones grandes, bordes gruesos, áreas táctiles de al menos 92 px de alto y separación suficiente. |
| Ancho de pantalla | Los recuadros usan `flex-wrap`: crecen según el texto y llenan cada fila disponible, en lugar de una grilla rígida de dos columnas. |
| Baja ambigüedad | Blanco, negro y gris; amarillo solo para una alerta real. Sin gradientes, ilustraciones ni color decorativo. |
| Sin ruido visual | No hay títulos generales de pantalla. Cada paso se comunica mediante una instrucción directa, por ejemplo: “¿Dónde estás contando?”. |
| Lectura rápida | La bodega y el inventario base permanecen arriba; la referencia y cantidad ocupan el espacio dominante de su paso. |

## Datos que usa

El prototipo consume `stock-erp.json` y conserva las separaciones del modelo:

```text
physicalWarehouseId  → lugar físico del conteo
inventoryBaseId      → fuente que carga las referencias
referenceId          → identidad compartida del producto
quantity + unit      → resultado del conteo
```

No presenta una relación inventada entre bodega física e inventario base.

## Flujo navegable

```mermaid
flowchart LR
    A[Bodega física] --> B[Inventario base]
    B --> C[Referencias con código, unidad y SD]
    C --> D[Cantidad]
    D --> E[Revisión]
    E --> F{¿Alerta?}
    F -- No --> G[Guardar]
    F -- Sí --> H[Corregir o confirmar excepción]
    H --> G
    G --> C
```

### 1. Bodega física

Se muestran todas las bodegas disponibles como recuadros grandes que se adaptan a su texto y ocupan el ancho disponible. Cada recuadro contiene nombre e identificador temporal.

### 2. Inventario base

Se muestran las ocho fuentes de inventario como recuadros grandes. La instrucción aclara que esta elección carga referencias, pero no cambia la bodega física.

### 3. Referencias

Cada referencia ocupa todo el ancho disponible y muestra:

```text
NOMBRE DEL ARTÍCULO                         UNIDAD
Código: 7290                                Referencia SD: 333
```

La búsqueda se mantiene arriba de la lista. El estado `CONTADO` se ve sobre la misma fila, sin ocultar los demás datos.

### 4. Cantidad y revisión

La cantidad usa teclado numérico grande. La revisión presenta en un bloque de datos: bodega, inventario base, referencia, unidad y cantidad. El botón principal es siempre la acción que permite continuar.

### 5. Alerta y confirmación

Una alerta usa amarillo solo cuando la cantidad tiene una diferencia material frente al `SD` de la fuente elegida. El mensaje debe aclarar que ese valor es una referencia del inventario base, no el stock confirmado de la bodega física.

## Criterios de aceptación visual

- [ ] No hay título general ni elementos de marca en la interfaz.
- [ ] La barra de contexto se ve en todas las pantallas.
- [ ] Los recuadros ocupan el ancho disponible y se adaptan a la longitud del texto.
- [ ] La lista de referencias muestra nombre, código, unidad y `SD` sin entrar a una pantalla secundaria.
- [ ] La interfaz usa contraste alto y funciona sin depender de color para comunicar estado.
- [ ] Cada conteo guardado conserva bodega física, inventario base y referencia como campos separados.
