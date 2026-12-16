# Mi Tienda

Tienda en línea de ropa, zapatos y accesorios, con una prenda nueva cada día. Está hecha con HTML, CSS y JavaScript, sin instalar nada: abre `index.html` en el navegador y funciona.

## Cómo está pensada

- **El lazo.** La portada muestra las prendas más recientes colgadas en un lazo. La más nueva le da sus colores a todo el sitio, así que la tienda cambia de color cada día.
- **Cada prenda en su casa.** Las fichas están pintadas como casas de pueblo, con pared y zócalo.
- **Ofertas automáticas.** A los 30 días de publicada, una prenda baja 20%.
- **Dibujos propios.** Cada prenda se dibuja en SVG a partir de su tipo, patrón y colores.

## Páginas

| Archivo | Qué hace |
| --- | --- |
| `index.html` | El lazo, los días anteriores, las ofertas y la ubicación |
| `productos.html` | Todo el catálogo, con búsqueda, categorías y orden por precio |
| `prenda.html` | Detalle de una prenda y elección de talla |
| `ofertas.html` | Prendas con descuento y las próximas en bajar |
| `carrito.html` | Carrito y pedido |
| `mi_cuenta.html` | Datos de entrega y pedidos, guardados en el navegador |

## Configuración

En `js/config.js` van el WhatsApp, el correo, Facebook, los días para la oferta y el descuento. Con un número de WhatsApp, el carrito envía el pedido por ahí. Sin él, la tienda funciona como demostración.

## Agregar una prenda

1. Mira qué se puede usar: `node herramientas/agregar-prenda.js --estado`
2. Escribe la prenda en un archivo JSON:

```json
{
  "nombre": "Playera Semuc",
  "tipo": "playera",
  "patron": "liso",
  "color": "#1f7f74",
  "color2": "#f7f4ec",
  "color3": "#f2b632",
  "estampa": "hoja",
  "pared": "rosa",
  "precio": 95,
  "descripcion": "Algodón suave color poza, con una hoja al frente."
}
```

3. Agrégala: `node herramientas/agregar-prenda.js nueva.json`

Para usar una foto tuya en lugar del dibujo, agrega `"foto": "img/mi-foto.jpg"`.

## Créditos

Hecho por Gerson Batun. Tipografías: Lalezar y Karla, con licencia SIL Open Font License (ver `fuentes/`).

## Licencia

MIT.
