/* =========================================================
   Mi Tienda - tienda.js
   Muestra el catálogo, las ofertas, el carrito y la cuenta.
   ========================================================= */
(function () {
    'use strict';

    var CATEGORIAS = {
        camisas: 'Camisas y playeras',
        abrigos: 'Chumpas y suéteres',
        pantalones: 'Pantalones',
        vestidos: 'Vestidos y faldas',
        zapatos: 'Zapatos',
        accesorios: 'Accesorios'
    };
    var esc = Dibujo.escapar;
    var $ = function (sel) { return document.querySelector(sel); };

    /* ---------- Fechas (hora de Guatemala) ---------- */
    var HOY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date());
    function dia(fecha) { return Date.parse(fecha + 'T00:00:00Z') / 86400000; }
    function edad(p) { return dia(HOY) - dia(p.fecha); }
    function fechaLarga(numeroDia, conSemana) {
        var o = { day: 'numeric', month: 'long', timeZone: 'UTC' };
        if (conSemana) { o.weekday = 'long'; }
        return new Intl.DateTimeFormat('es-GT', o).format(new Date(numeroDia * 86400000));
    }

    /* ---------- Catálogo ---------- */
    // Las prendas con fecha futura no se muestran hasta su día
    var prendas = PRENDAS.filter(function (p) { return Dibujo.TIPOS[p.tipo] && edad(p) >= 0; })
        .sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
    function buscar(id) { return prendas.filter(function (p) { return p.id === id; })[0]; }
    function categoria(p) { return Dibujo.TIPOS[p.tipo].categoria; }
    function enOferta(p) { return edad(p) >= TIENDA.diasParaOferta; }
    function precio(p) { return enOferta(p) ? Math.round(p.precio * (1 - TIENDA.descuento)) : p.precio; }
    function q(n) { return 'Q' + n.toLocaleString('es-GT'); }
    function htmlPrecio(p) {
        return enOferta(p) ? '<s><span class="solo-lector">Antes </span>' + q(p.precio) + '</s> <strong><span class="solo-lector">Ahora </span>' + q(precio(p)) + '</strong>' : '<strong>' + q(p.precio) + '</strong>';
    }
    function tiempo(p) {
        var e = edad(p);
        return e === 0 ? 'Tendida hoy' : e === 1 ? 'Tendida ayer' : 'Tendida hace ' + e + ' días';
    }
    function enlace(p) { return 'prenda.html?id=' + encodeURIComponent(p.id); }
    // Si la prenda tiene "foto", se usa en lugar del dibujo
    function imagen(p) {
        return p.foto ? '<img src="' + esc(p.foto) + '" alt="' + esc(p.nombre) + '" loading="lazy">' : Dibujo.ficha(p);
    }
    function colores(p) {
        var c = Dibujo.PAREDES[p.pared] || Dibujo.PAREDES.cal;
        return '--pared:' + c.pared + ';--zocalo:' + c.zocalo;
    }
    function casa(p) {
        return '<li><a class="casa" href="' + enlace(p) + '" style="' + colores(p) + '"><span class="casa-pared">' + imagen(p) + '</span>' +
            '<span class="casa-zocalo"><span class="casa-nombre">' + esc(p.nombre) + '</span><span class="casa-precio">' + htmlPrecio(p) + '</span><span class="casa-tiempo">' + tiempo(p) + '</span></span></a></li>';
    }
    function pintarCalle(el, lista) { if (el) { el.innerHTML = lista.map(casa).join(''); } }

    /* ---------- Guardado en el navegador ---------- */
    function leer(clave, defecto) {
        try { return JSON.parse(localStorage.getItem('mitienda-' + clave)) || defecto; } catch (e) { return defecto; }
    }
    function guardar(clave, valor) {
        try { localStorage.setItem('mitienda-' + clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
    }
    var carrito = leer('carrito', []).filter(function (r) { return buscar(r.id); });
    function cuantas() { return carrito.reduce(function (s, r) { return s + r.cantidad; }, 0); }
    function total() { return carrito.reduce(function (s, r) { return s + r.cantidad * precio(buscar(r.id)); }, 0); }
    function guardarCarrito() {
        guardar('carrito', carrito);
        var n = cuantas(), el = $('#cuenta-carrito');
        if (el) { el.textContent = n; el.hidden = !n; }
    }

    /* ---------- Menú ---------- */
    var botonMenu = $('#boton-menu');
    if (botonMenu) {
        botonMenu.addEventListener('click', function () {
            var abierto = botonMenu.getAttribute('aria-expanded') === 'true';
            botonMenu.setAttribute('aria-expanded', String(!abierto));
            $('#menu').classList.toggle('abierto', !abierto);
        });
    }

    /* ---------- Inicio: el lazo ---------- */
    function pintarLazo() {
        var caja = $('#lazo'), w = caja.clientWidth, h = caja.clientHeight;
        var angosto = w < 700, comba = angosto ? 14 : 34, escala = (h - comba - 36) / 395, chica = escala * 0.8;
        var y0 = 20 * escala + 6;
        function y(x) { return y0 + comba * 4 * (x / w) * (1 - x / w); }
        var centro = angosto ? w / 2 : w * 0.77;
        var paso = 350 * chica, salto = 385 * (escala + chica) / 2;
        var puestos = [{ p: prendas[0], x: centro, s: escala }], i = 1, x;
        for (x = centro - salto; x > -160 * chica && i < prendas.length; x -= paso) { puestos.push({ p: prendas[i++], x: x, s: chica }); }
        for (x = centro + salto; x < w + 160 * chica && i < prendas.length; x += paso) { puestos.push({ p: prendas[i++], x: x, s: chica }); }
        var cuerda = 'M-4 ' + y0 + 'Q' + w / 2 + ' ' + (y0 + comba * 2) + ' ' + (w + 4) + ' ' + y0;
        caja.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-label="Las prendas más recientes, colgadas en el lazo">' +
            '<path d="' + cuerda + '" fill="none" stroke="#f9f6ee" stroke-width="4"/><path d="' + cuerda + '" transform="translate(0 2.5)" fill="none" stroke="#1d2733" stroke-opacity=".3" stroke-width="1.5"/>' +
            puestos.map(function (c) {
                return '<a href="' + enlace(c.p) + '" aria-label="' + esc(c.p.nombre) + ', ' + q(precio(c.p)) + '"><g transform="translate(' + c.x.toFixed(1) + ' ' + y(c.x).toFixed(1) + ') scale(' + c.s.toFixed(3) + ')">' +
                    '<g class="colgada" style="animation-delay:' + Math.round(c.x / w * 500) + 'ms"><g transform="translate(-200 -40)"><rect x="50" y="30" width="300" height="370" fill="transparent"/>' + Dibujo.grupo(c.p) + '</g></g></g></a>';
            }).join('') + '</svg>';
    }
    function inicio() {
        var p = prendas[0], ancho = 0;
        $('#hoy').innerHTML = '<p>' + (edad(p) === 0 ? 'Hoy, ' : 'La más nueva, del ') + fechaLarga(dia(p.fecha), true) + '</p><h2>' + esc(p.nombre) + '</h2>' +
            '<a class="boton claro" href="' + enlace(p) + '">Ver la prenda, ' + q(precio(p)) + '</a>';
        function ajustar() {
            var w = $('#lazo').clientWidth;
            if (w !== ancho) { ancho = w; pintarLazo(); }
        }
        ajustar();
        window.addEventListener('resize', ajustar);
        pintarCalle($('#recientes'), prendas.slice(1, 9));
        var ofertas = prendas.filter(enOferta);
        pintarCalle($('#muestra-ofertas'), ofertas.slice(0, 3));
        $('#bloque-ofertas').hidden = !ofertas.length;
    }

    /* ---------- Tienda ---------- */
    function tienda() {
        var POR_PAGINA = 24, visibles = POR_PAGINA;
        var params = new URLSearchParams(location.search);
        var actual = CATEGORIAS[params.get('categoria')] ? params.get('categoria') : 'todas';
        var texto = $('#buscar'), orden = $('#orden');
        function normal(t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
        function cuenta(c) { return prendas.filter(function (p) { return c === 'todas' || categoria(p) === c; }).length; }
        $('#categorias').innerHTML = ['todas'].concat(Object.keys(CATEGORIAS)).map(function (c) {
            return '<button type="button" class="filtro" data-c="' + c + '">' + (CATEGORIAS[c] || 'Todo') + ' <span>' + cuenta(c) + '</span></button>';
        }).join('');
        function pintar() {
            var t = normal(texto.value.trim());
            var lista = prendas.filter(function (p) {
                return (actual === 'todas' || categoria(p) === actual) &&
                    (!t || normal(p.nombre + ' ' + p.descripcion + ' ' + Dibujo.TIPOS[p.tipo].nombre).indexOf(t) >= 0);
            });
            if (orden.value === 'menor') { lista.sort(function (a, b) { return precio(a) - precio(b); }); }
            if (orden.value === 'mayor') { lista.sort(function (a, b) { return precio(b) - precio(a); }); }
            document.querySelectorAll('.filtro').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === actual)); });
            pintarCalle($('#catalogo'), lista.slice(0, visibles));
            $('#resultado').textContent = lista.length === 1 ? '1 prenda' : lista.length + ' prendas';
            $('#sin-resultados').hidden = lista.length > 0;
            $('#ver-mas').hidden = lista.length <= visibles;
        }
        $('#categorias').addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) { return; }
            actual = b.dataset.c; visibles = POR_PAGINA;
            history.replaceState(null, '', actual === 'todas' ? 'productos.html' : '?categoria=' + actual);
            pintar();
        });
        texto.addEventListener('input', function () { visibles = POR_PAGINA; pintar(); });
        orden.addEventListener('change', pintar);
        $('#ver-mas').addEventListener('click', function () { visibles += POR_PAGINA; pintar(); });
        $('#limpiar').addEventListener('click', function () { texto.value = ''; actual = 'todas'; pintar(); texto.focus(); });
        pintar();
    }

    /* ---------- Una prenda ---------- */
    function prenda() {
        var p = buscar(new URLSearchParams(location.search).get('id')), caja = $('#detalle');
        if (!p) {
            caja.innerHTML = '<div class="vacio"><h1>Esa prenda ya no está en el lazo</h1><p>Puede que el enlace esté incompleto.</p><a class="boton" href="productos.html">Ver toda la tienda</a></div>';
            return;
        }
        document.title = p.nombre + ' | Mi Tienda';
        var tipo = Dibujo.TIPOS[p.tipo], unica = tipo.tallas.length === 1;
        caja.innerHTML = '<div class="detalle" style="' + colores(p) + '"><div class="detalle-pared">' + imagen(p) + '</div>' +
            '<div class="detalle-texto"><p class="migas"><a href="productos.html?categoria=' + categoria(p) + '">' + CATEGORIAS[categoria(p)] + '</a></p>' +
            '<h1>' + esc(p.nombre) + '</h1><p class="detalle-precio">' + htmlPrecio(p) + '</p><p class="detalle-desc">' + esc(p.descripcion) + '</p>' +
            '<form id="agregar"><fieldset><legend>' + (unica ? 'Talla única' : 'Elige tu talla') + '</legend><div class="tallas">' +
            tipo.tallas.map(function (t) { return '<label><input type="radio" name="talla" value="' + t + '" required' + (unica ? ' checked' : '') + '><span>' + t + '</span></label>'; }).join('') +
            '</div></fieldset><button class="boton" type="submit">Agregar al carrito</button><p id="aviso" class="aviso" role="status"></p></form>' +
            '<p class="detalle-nota">' + tiempo(p) + '. ' + (enOferta(p) ? 'Ya pasó ' + TIENDA.diasParaOferta + ' días en el lazo, por eso lleva ' + TIENDA.descuento * 100 + '% de descuento.' :
                'Si sigue en el lazo el ' + fechaLarga(dia(p.fecha) + TIENDA.diasParaOferta) + ', baja a ' + q(Math.round(p.precio * (1 - TIENDA.descuento))) + '.') + '</p></div></div>';
        $('#agregar').addEventListener('submit', function (e) {
            e.preventDefault();
            var talla = e.target.elements.talla.value;
            var r = carrito.filter(function (x) { return x.id === p.id && x.talla === talla; })[0];
            if (r) { r.cantidad++; } else { carrito.push({ id: p.id, talla: talla, cantidad: 1 }); }
            guardarCarrito();
            $('#aviso').innerHTML = 'Agregada al carrito' + (unica ? '' : ', talla ' + esc(talla)) + '. <a href="carrito.html">Ver carrito</a>';
        });
        var otras = prendas.filter(function (x) { return x !== p; });
        var mismas = otras.filter(function (x) { return categoria(x) === categoria(p); });
        pintarCalle($('#otras'), mismas.concat(otras.filter(function (x) { return mismas.indexOf(x) < 0; })).slice(0, 4));
        $('#bloque-otras').hidden = false;
    }

    /* ---------- Ofertas ---------- */
    function ofertas() {
        var lista = prendas.filter(enOferta);
        pintarCalle($('#ofertas'), lista);
        $('#sin-ofertas').hidden = lista.length > 0;
        var proximas = prendas.filter(function (p) { return !enOferta(p); }).reverse().slice(0, 5);
        $('#bloque-proximas').hidden = !proximas.length;
        $('#proximas').innerHTML = proximas.map(function (p) {
            return '<li><a href="' + enlace(p) + '">' + esc(p.nombre) + '</a><span>baja a ' + q(Math.round(p.precio * (1 - TIENDA.descuento))) + ' el ' + fechaLarga(dia(p.fecha) + TIENDA.diasParaOferta) + '</span></li>';
        }).join('');
    }

    /* ---------- Carrito ---------- */
    function paginaCarrito() {
        var datos = leer('datos', {}), form = $('#pedido');
        ['nombre', 'telefono', 'direccion'].forEach(function (k) { form.elements[k].value = datos[k] || ''; });
        $('#enviar-pedido').textContent = TIENDA.whatsapp ? 'Enviar pedido por WhatsApp' : 'Hacer pedido';
        $('#nota-pedido').textContent = TIENDA.whatsapp ? 'Se abre WhatsApp con tu pedido escrito. Ahí acordamos el pago y la entrega.' :
            'Esta tienda es una demostración: el pedido se guarda en tu cuenta de este navegador y no se cobra nada.';
        function pintar() {
            $('#carrito-vacio').hidden = carrito.length > 0;
            $('#carrito-lleno').hidden = !carrito.length;
            $('#renglones').innerHTML = carrito.map(function (r, i) {
                var p = buscar(r.id);
                return '<li style="' + colores(p) + '"><a class="mini" href="' + enlace(p) + '" tabindex="-1" aria-hidden="true">' + imagen(p) + '</a><div class="renglon-texto"><a href="' + enlace(p) + '">' + esc(p.nombre) + '</a><span>Talla ' + esc(r.talla) + '</span></div>' +
                    '<div class="cantidad"><button type="button" data-i="' + i + '" data-d="-1" aria-label="Quitar una ' + esc(p.nombre) + '">−</button><span>' + r.cantidad + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="Agregar una ' + esc(p.nombre) + '">+</button></div>' +
                    '<strong>' + q(precio(p) * r.cantidad) + '</strong></li>';
            }).join('');
            $('#total').textContent = q(total());
            guardarCarrito();
        }
        $('#renglones').addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) { return; }
            var i = +b.dataset.i, d = b.dataset.d;
            carrito[i].cantidad += +d;
            if (carrito[i].cantidad < 1) { carrito.splice(i, 1); }
            pintar();
            var otro = $('#renglones [data-i="' + i + '"][data-d="' + d + '"]');
            if (otro) { otro.focus(); }
        });
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var d = { nombre: form.elements.nombre.value.trim(), telefono: form.elements.telefono.value.trim(), direccion: form.elements.direccion.value.trim() };
            var renglones = carrito.map(function (r) { var p = buscar(r.id); return { nombre: p.nombre, talla: r.talla, cantidad: r.cantidad, precio: precio(p) }; });
            var monto = total(), pedidos = leer('pedidos', []);
            guardar('datos', d);
            pedidos.unshift({ fecha: HOY, total: monto, renglones: renglones });
            var guardado = guardar('pedidos', pedidos);
            if (TIENDA.whatsapp) {
                var t = 'Hola, quiero hacer este pedido:\n' + renglones.map(function (r) { return r.cantidad + ' x ' + r.nombre + ', talla ' + r.talla + ': ' + q(r.precio * r.cantidad); }).join('\n') +
                    '\nTotal: ' + q(monto) + '\n\nNombre: ' + d.nombre + '\nTeléfono: ' + d.telefono + '\nDirección: ' + d.direccion;
                window.open('https://wa.me/' + TIENDA.whatsapp + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
            }
            carrito = [];
            pintar();
            $('#carrito-vacio').hidden = true;
            $('#pedido-listo').hidden = false;
            $('#pedido-listo p').textContent = guardado ? 'Son ' + q(monto) + '. El detalle quedó guardado en tu cuenta.' : 'Son ' + q(monto) + '. Tu navegador no permite guardar datos, así que anota el total.';
            $('#pedido-listo h1').focus();
        });
        pintar();
    }

    /* ---------- Mi cuenta ---------- */
    function cuenta() {
        var form = $('#datos'), datos = leer('datos', {}), pedidos = leer('pedidos', []);
        ['nombre', 'telefono', 'direccion'].forEach(function (k) { form.elements[k].value = datos[k] || ''; });
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var ok = guardar('datos', { nombre: form.elements.nombre.value.trim(), telefono: form.elements.telefono.value.trim(), direccion: form.elements.direccion.value.trim() });
            $('#aviso-datos').textContent = ok ? 'Datos guardados.' : 'Tu navegador no permite guardar datos. Revisa si estás en modo privado.';
        });
        $('#sin-pedidos').hidden = pedidos.length > 0;
        $('#pedidos').innerHTML = pedidos.map(function (o) {
            return '<li><div><strong>' + fechaLarga(dia(o.fecha), true) + '</strong><strong>' + q(o.total) + '</strong></div><p>' +
                o.renglones.map(function (r) { return r.cantidad + ' ' + esc(r.nombre) + ' (' + esc(r.talla) + ')'; }).join(', ') + '</p></li>';
        }).join('');
    }

    /* ---------- Contacto (solo lo que esté en config.js) ---------- */
    var contacto = $('#formas-contacto');
    if (contacto) {
        var f = [];
        if (TIENDA.whatsapp) { f.push('<a href="https://wa.me/' + esc(TIENDA.whatsapp) + '" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>'); }
        if (TIENDA.correo) { f.push('<a href="mailto:' + esc(TIENDA.correo) + '">' + esc(TIENDA.correo) + '</a>'); }
        if (TIENDA.facebook) { f.push('<a href="' + esc(TIENDA.facebook) + '" target="_blank" rel="noopener">Facebook</a>'); }
        contacto.innerHTML = f.map(function (x) { return '<li>' + x + '</li>'; }).join('');
        contacto.hidden = !f.length;
        $('#direccion').textContent = TIENDA.direccion;
    }

    var estilo = document.createElement('style');
    estilo.textContent = Dibujo.CSS;
    document.head.appendChild(estilo);
    $('#anio').textContent = HOY.slice(0, 4);
    guardarCarrito();
    var paginas = { inicio: inicio, tienda: tienda, prenda: prenda, ofertas: ofertas, carrito: paginaCarrito, cuenta: cuenta };
    (paginas[document.body.dataset.pagina] || function () {})();
})();
