/* =========================================================
   Mi Tienda - dibujo.js
   Dibuja cada prenda en SVG a partir de sus datos
   (tipo, patrón y colores). Funciona en el navegador y en Node.
   Lienzo de cada prenda: 400 x 440, colgada de y = 36.
   ========================================================= */
(function (raiz) {
    'use strict';

    var contador = 0;

    /* ---------- Colores de las paredes (pared + zócalo) ---------- */
    var PAREDES = {
        agua:  { pared: '#9ad5cb', zocalo: '#0d5757' },
        maiz:  { pared: '#f8cf5f', zocalo: '#83370f' },
        rosa:  { pared: '#f4b3b9', zocalo: '#8e1f3f' },
        cielo: { pared: '#a8cfef', zocalo: '#1c3f8c' },
        jade:  { pared: '#b9db9a', zocalo: '#2c5a2e' },
        lila:  { pared: '#cdbdea', zocalo: '#4a2c82' },
        cal:   { pared: '#e6ecee', zocalo: '#3a4653' }
    };

    /* ---------- Utilidades de color ---------- */
    function aRgb(hex) {
        return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
    }
    function mezclar(a, b, t) {
        var x = aRgb(a), y = aRgb(b);
        return '#' + x.map(function (v, i) {
            return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2);
        }).join('');
    }
    function luz(hex) {
        var c = aRgb(hex);
        return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255;
    }

    /* ---------- Patrones de tela ---------- */
    var PATRONES = {
        'liso': null,
        'rayas': function (a, b) {
            return [48, 48, '<rect width="48" height="48" fill="' + a + '"/><rect y="16" width="48" height="18" fill="' + b + '"/>'];
        },
        'rayas-finas': function (a, b) {
            return [22, 22, '<rect width="22" height="22" fill="' + a + '"/><rect x="9" width="4" height="22" fill="' + b + '"/>'];
        },
        'cuadros': function (a, b, c) {
            return [64, 64, '<rect width="64" height="64" fill="' + a + '"/>' +
                '<rect x="10" width="26" height="64" fill="' + b + '" opacity=".6"/><rect y="10" width="64" height="26" fill="' + b + '" opacity=".6"/>' +
                '<rect x="49" width="4" height="64" fill="' + c + '" opacity=".9"/><rect y="49" width="64" height="4" fill="' + c + '" opacity=".9"/>'];
        },
        'lunares': function (a, b) {
            return [44, 44, '<rect width="44" height="44" fill="' + a + '"/><circle cx="11" cy="11" r="7" fill="' + b + '"/><circle cx="33" cy="33" r="7" fill="' + b + '"/>'];
        },
        'rombos': function (a, b, c) {
            return [60, 84, '<rect width="60" height="84" fill="' + a + '"/><path d="M30 6 54 42 30 78 6 42Z" fill="' + b + '"/>' +
                '<path d="M0 0 60 84M60 0 0 84" stroke="' + c + '" stroke-width="2.5" stroke-dasharray="7 5" fill="none"/>'];
        },
        'flores': function (a, b, c) {
            function flor(x, y, r) {
                var s = '';
                for (var i = 0; i < 5; i++) {
                    var g = i * 72 * Math.PI / 180;
                    s += '<circle cx="' + (x + Math.sin(g) * r).toFixed(1) + '" cy="' + (y - Math.cos(g) * r).toFixed(1) + '" r="' + (r * 0.72).toFixed(1) + '" fill="' + b + '"/>';
                }
                return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.55).toFixed(1) + '" fill="' + c + '"/>';
            }
            return [72, 72, '<rect width="72" height="72" fill="' + a + '"/>' + flor(20, 20, 8) + flor(54, 54, 10)];
        },
        'jaspe': function (a, b, c) {
            // Inspirado en las telas jaspeadas de Guatemala
            return [56, 72, '<rect width="56" height="72" fill="' + a + '"/>' +
                '<path d="M0 14h8v-5h8v-5h8v5h8v5h8v5h8v-5h8v8h-8v5h-8v-5h-8v-5h-8v-5h-8v5h-8v5h-8z" fill="' + b + '"/>' +
                '<path d="M4 44v14M12 40v22M20 44v14M36 46v10M44 42v18M52 46v10" stroke="' + c + '" stroke-width="3.5" fill="none"/>' +
                '<path d="M0 30h56M0 69h56" stroke="' + b + '" stroke-width="2.5"/>'];
        },
        'zigzag': function (a, b, c) {
            return [48, 66, '<rect width="48" height="66" fill="' + a + '"/>' +
                '<path d="M-6 24 12 6 36 30 54 12" stroke="' + b + '" stroke-width="10" fill="none"/>' +
                '<path d="M-6 57 12 39 36 63 54 45" stroke="' + c + '" stroke-width="5" fill="none"/>'];
        },
        'bloque': function (a, b, c) {
            return [400, 440, '<rect width="400" height="440" fill="' + a + '"/><rect y="196" width="400" height="244" fill="' + b + '"/><rect y="188" width="400" height="14" fill="' + c + '"/>'];
        }
    };

    /* ---------- Estampas para playeras y sudaderas (centradas en 0,0) ---------- */
    var ESTAMPAS = {
        'volcan': function (b, c) {
            return '<circle cx="24" cy="-30" r="15" fill="' + c + '"/><path d="M-58 36-14-28Q-6-22 0-27T14-26L58 36Z" fill="' + b + '"/><path d="M-14-28Q-6-22 0-27T14-26L24-11 12-2 2-13-8 0-20-8-26-11Z" fill="' + c + '"/>';
        },
        'sol': function (b, c) {
            var s = '';
            for (var i = 0; i < 12; i++) { s += '<path d="M-6-34 0-56 6-34Z" fill="' + c + '" transform="rotate(' + i * 30 + ')"/>'; }
            return s + '<circle r="28" fill="' + b + '"/>';
        },
        'barrilete': function (b, c) {
            return '<path d="M0-52 37-37 52 0 37 37 0 52-37 37-52 0-37-37Z" fill="' + b + '"/><path d="M0-52 37 37-52 0 37-37 0 52-37-37 52 0-37 37Z" fill="' + c + '"/><circle r="13" fill="' + b + '"/>' +
                '<path d="M0 52q-12 14 0 24t-4 22" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
        },
        'cafe': function (b, c) {
            return '<path d="M-38-12H26V14Q26 42-6 42T-38 14Z" fill="' + b + '"/><path d="M26-4h10q12 0 12 13T34 22H24" stroke="' + b + '" stroke-width="7" fill="none"/>' +
                '<path d="M-22-22q-9-10 0-19t0-17M-4-22q-9-10 0-19t0-17M14-22q-9-10 0-19t0-17" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
        },
        'hoja': function (b, c) {
            return '<path d="M0 54Q-52 8 0-56 52 8 0 54Z" fill="' + b + '"/><path d="M0 62V-36M0 30-20 8M0 30 20 8M0 6-17-14M0 6 17-14" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
        },
        'ola': function (b, c) {
            return '<circle cx="-18" cy="-26" r="18" fill="' + c + '"/><path d="M-60 36Q-58-26 4-34 46-36 50-2 34-18 20-8T24 18Q42 24 60 14V36Z" fill="' + b + '"/>';
        }
    };

    /* ---------- Piezas reutilizables ---------- */
    function puntada(d) { return '<path d="' + d + '" class="puntada"/>'; }
    function linea(d) { return '<path d="' + d + '" class="linea"/>'; }
    function boton(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="5" class="boton"/>'; }
    function espejo(d) { return '<g transform="translate(400 0) scale(-1 1)">' + d + '</g>'; }
    function ambos(d) { return d + espejo(d); }
    function nums(de, a, paso) { var r = []; for (var i = de; i <= a; i += paso) { r.push(i); } return r; }

    var MANGA_CORTA = 'M272 48 352 118 310 168 283 144Q288 92 272 48Z';
    var MANGA_LARGA = 'M270 48Q318 66 328 126L352 342 308 348 283 158Q288 96 270 48Z';
    var PUNO = 'M308 348 352 342 355 368 312 374Z';
    var TORSO = 'M158 38Q200 66 242 38L272 48Q290 96 284 150L288 378Q200 390 112 378L116 150Q110 96 128 48Z';
    var TORSO_RECTO = 'M158 38Q200 66 242 38L272 48Q290 96 284 158L286 352H114L116 158Q110 96 128 48Z';
    var CUELLO_ATRAS = '<path d="M158 38Q200 48 242 38 200 68 158 38Z" class="adentro"/>';
    var PINZAS_HOMBRO = [[146, 42], [254, 42]];

    /* Cada tipo devuelve:
       tela: trazos que llevan el patrón
       acento: trazos en color2
       encima: costuras y detalles
       pinzas: dónde muerden los ganchos */
    var TIPOS = {
        'playera': {
            categoria: 'camisas', nombre: 'Playera', tallas: ['S', 'M', 'L', 'XL'], estampa: true,
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_CORTA, TORSO],
                    mangas: 1,
                    encima: '<path d="M156 38Q200 74 244 38" class="ribete"/>' + puntada('M114 364Q200 376 286 364') + ambos(puntada('M302 158 342 111')),
                    pinzas: PINZAS_HOMBRO
                };
            }
        },
        'polo': {
            categoria: 'camisas', nombre: 'Polo', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_CORTA, TORSO],
                    mangas: 1,
                    encima: '<path d="M186 56H214V142H186Z" class="acento borde"/>' + boton(200, 84) + boton(200, 112) +
                        ambos('<path d="M242 34 200 60 226 94 262 48Z" class="acento borde"/><path d="M310 168 352 118 344 110 302 159Z" class="acento borde"/>') + puntada('M114 364Q200 376 286 364'),
                    pinzas: [[140, 46], [260, 46]]
                };
            }
        },
        'camisa': {
            categoria: 'camisas', nombre: 'Camisa', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_LARGA, 'M158 38 200 62 242 38 272 48Q290 96 284 158L290 350Q262 396 200 386 138 396 110 350L116 158Q110 96 128 48Z', PUNO],
                    mangas: 1, extras: 1,
                    encima: linea('M188 62V386M212 62V386') + [92, 140, 188, 236, 284, 332].map(function (y) { return boton(200, y); }).join('') +
                        '<path d="M228 142h44v42l-22 12-22-12z" class="relleno borde"/>' + puntada('M232 152h36') +
                        ambos('<path d="M242 32 200 60 224 96 260 50Z" class="relleno borde"/>'),
                    pinzas: [[140, 46], [260, 46]]
                };
            }
        },
        'guayabera': {
            categoria: 'camisas', nombre: 'Guayabera', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_CORTA, 'M158 38 200 62 242 38 272 48Q290 96 284 150L290 382H110L116 150Q110 96 128 48Z'],
                    mangas: 1,
                    encima: linea('M190 62V382M210 62V382') + [98, 150, 202, 254, 306].map(function (y) { return boton(200, y); }).join('') +
                        ambos('<path d="M234 76V382M241 74V382M248 72V382" class="bordado"/><path d="M226 262h52v62h-52z" class="relleno borde"/>' + boton(252, 272) + '<path d="M242 32 200 60 224 94 260 50Z" class="relleno borde"/>'),
                    pinzas: [[140, 46], [260, 46]]
                };
            }
        },
        'blusa': {
            categoria: 'camisas', nombre: 'Blusa', tallas: ['S', 'M', 'L'],
            dibujar: function () {
                return {
                    atras: '<path d="M140 40Q200 50 260 40 246 82 200 84 154 82 140 40Z" class="adentro"/>',
                    tela: ['M262 42Q330 62 342 132 332 162 290 158L274 116Z', 'M138 40Q156 84 200 84T262 40L276 48 280 170 304 336Q200 356 96 336L120 170 124 48Z'],
                    mangas: 1,
                    encima: '<path d="M139 42Q156 86 200 86T261 42" class="ribete"/><path d="M118 186Q200 198 282 186" class="ribete fino"/>' +
                        ambos('<path d="M290 160Q330 164 343 134" class="ribete"/>') + linea('M140 200 122 336M170 204 160 342M200 204V346M230 204 240 342M260 200 278 336'),
                    pinzas: [[132, 44], [268, 44]]
                };
            }
        },
        'sudadera': {
            categoria: 'abrigos', nombre: 'Sudadera', tallas: ['S', 'M', 'L', 'XL'], estampa: true,
            dibujar: function () {
                return {
                    tela: [MANGA_LARGA, TORSO_RECTO],
                    mangas: 1,
                    encima: '<path d="M114 352H286L283 380H117Z" class="acento borde"/>' + ambos('<path d="' + PUNO + '" class="acento borde"/>') +
                        '<path d="M150 262H250L272 338H128Z" class="relleno borde"/>' + puntada('M155 270 135 330M245 270 265 330') +
                        '<path d="M136 46Q142 14 200 12T264 46Q250 96 200 104 150 96 136 46Z" class="relleno borde"/><path d="M160 46Q166 30 200 29T240 46Q230 82 200 88 170 82 160 46Z" class="adentro"/>' +
                        '<path d="M178 88Q174 122 178 150M222 88Q226 118 221 142" class="cordon"/>',
                    pinzas: [[158, 22], [242, 22]], estampaY: 190, estampaK: 0.72
                };
            }
        },
        'sueter': {
            categoria: 'abrigos', nombre: 'Suéter', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_LARGA, TORSO_RECTO],
                    mangas: 1,
                    encima: '<path d="M114 350H286L282 380H118Z" class="acento borde"/>' + linea(nums(128, 272, 12).map(function (x) { return 'M' + x + ' 353V378'; }).join('')) +
                        ambos('<path d="' + PUNO + '" class="acento borde"/>') + '<path d="M155 36Q200 80 245 36" class="ribete grueso"/>',
                    pinzas: PINZAS_HOMBRO
                };
            }
        },
        'chumpa': {
            categoria: 'abrigos', nombre: 'Chumpa', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [TORSO_RECTO],
                    acento: [MANGA_LARGA],
                    encima: '<path d="M114 350H286L282 380H118Z" class="tercero borde"/>' + ambos('<path d="' + PUNO + '" class="tercero borde"/>') +
                        '<path d="M152 34Q200 78 248 34L256 54Q200 98 144 54Z" class="tercero borde"/>' +
                        '<path d="M200 76V380" class="zipper"/><path d="M196 92h8v20h-8z" class="metal"/>' + ambos('<path d="M240 250 262 310" class="ribete fino"/>'),
                    pinzas: PINZAS_HOMBRO
                };
            }
        },
        'chumpa-de-lona': {
            categoria: 'abrigos', nombre: 'Chumpa de lona', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: [MANGA_LARGA, 'M158 38 200 62 242 38 272 48Q290 96 284 158L284 340H116L116 158Q110 96 128 48Z', PUNO],
                    mangas: 1, extras: 1,
                    encima: '<path d="M115 340H285V368H115Z" class="relleno borde"/>' + linea('M190 62V368M210 62V368M118 126H190M210 126H282') + puntada('M119 132H188M212 132H281M119 347H281M119 361H281M186 66V364M214 66V364') +
                        [104, 156, 208, 260, 312, 354].map(function (y) { return '<circle cx="200" cy="' + y + '" r="5" class="metal"/>'; }).join('') +
                        ambos('<path d="M224 132h44v12l-22 12-22-12z" class="relleno borde"/><circle cx="246" cy="147" r="4" class="metal"/>' + puntada('M228 158 234 220H258L264 158M240 250 254 326') +
                            '<path d="M244 30 200 60 226 100 266 50Z" class="acento borde"/>'),
                    pinzas: [[140, 46], [260, 46]]
                };
            }
        },
        'chaleco': {
            categoria: 'abrigos', nombre: 'Chaleco acolchado', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    atras: CUELLO_ATRAS,
                    tela: ['M152 44Q200 68 248 44L276 52Q262 110 290 156L292 206 288 254 292 304 284 360Q200 372 116 360L108 304 112 254 108 206 110 156Q138 110 124 52Z'],
                    encima: '<path d="M150 22H250V58Q200 78 150 58Z" class="relleno borde"/>' +
                        linea('M128 106Q164 118 197 106M272 106Q236 118 203 106M110 156Q152 170 197 156M290 156Q248 170 203 156M109 206Q152 220 197 206M291 206Q248 220 203 206M112 254Q152 268 197 254M288 254Q248 268 203 254M109 306Q152 320 197 306M291 306Q248 320 203 306') +
                        ambos('<path d="M276 52Q262 110 290 156" class="ribete"/><path d="M244 276v44" class="ribete fino"/>') +
                        '<path d="M200 26V365" class="zipper"/><path d="M196 34h8v20h-8z" class="metal"/>',
                    pinzas: [[164, 30], [236, 30]]
                };
            }
        },
        'pantalon': {
            categoria: 'pantalones', nombre: 'Pantalón', tallas: ['28', '30', '32', '34', '36'],
            dibujar: function () {
                return {
                    tela: ['M122 38H278L300 402H222L200 168 178 402H100Z'],
                    encima: linea('M121 62H279M200 62V168') + puntada('M208 64V116Q206 130 200 134') + boton(200, 50) +
                        ambos(linea('M248 62Q250 96 282 104') + '<path d="M236 34h9v32h-9z" class="relleno borde"/>' + linea('M256 130 264 396')),
                    pinzas: [[142, 40], [258, 40]]
                };
            }
        },
        'jeans': {
            categoria: 'pantalones', nombre: 'Pantalón de lona', tallas: ['28', '30', '32', '34', '36'],
            dibujar: function () {
                return {
                    tela: ['M120 38H280L296 402H220L200 172 180 402H104Z'],
                    encima: '<path d="M222 190Q236 290 246 402H262Q256 280 244 190Z" class="lavado"/><path d="M178 190Q164 290 154 402H138Q144 280 156 190Z" class="lavado"/>' +
                        linea('M119 62H281M200 62V172') + puntada('M122 42H278M122 57H278M208 64V116Q206 132 200 136') + '<circle cx="200" cy="50" r="6" class="metal"/>' +
                        ambos(puntada('M240 64Q244 98 283 106M224 390H292M222 396H292') + linea('M236 62Q240 102 283 111') + '<path d="M238 34h9v32h-9z" class="relleno borde"/>' + '<circle cx="246" cy="70" r="3" class="metal"/>'),
                    pinzas: [[142, 40], [258, 40]]
                };
            }
        },
        'cargo': {
            categoria: 'pantalones', nombre: 'Pantalón cargo', tallas: ['28', '30', '32', '34', '36'],
            dibujar: function () {
                return {
                    tela: ['M118 38H282L312 388H220L200 172 180 388H88Z'],
                    encima: linea('M117 62H283M200 62V172') + puntada('M208 64V116Q206 130 200 134') + boton(200, 50) +
                        ambos(linea('M244 62 284 112') + '<path d="M240 206h58l4 72h-58z" class="relleno borde"/><path d="M237 198h62l2 24h-62z" class="relleno borde"/>' + boton(269, 211) + linea('M268 224v52') +
                            '<path d="M220 388H312L306 406H226Z" class="acento borde"/>' + puntada('M224 330H306')),
                    pinzas: [[140, 40], [260, 40]]
                };
            }
        },
        'pantaloneta': {
            categoria: 'pantalones', nombre: 'Pantaloneta', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    tela: ['M116 64H284L318 284H212L200 176 188 284H82Z'],
                    encima: '<path d="M118 38H282L284 66H116Z" class="acento borde"/>' + linea(nums(130, 270, 10).map(function (x) { return 'M' + x + ' 42V62'; }).join('') + 'M200 66V176') +
                        '<path d="M190 62Q176 92 184 118M210 62Q224 88 214 112" class="cordon"/>' +
                        ambos(linea('M258 68Q262 104 292 120') + '<path d="M214 266H315L318 284H212Z" class="acento borde"/>'),
                    pinzas: [[140, 42], [260, 42]]
                };
            }
        },
        'falda': {
            categoria: 'vestidos', nombre: 'Falda', tallas: ['S', 'M', 'L'],
            dibujar: function () {
                return {
                    tela: ['M136 62H264L330 336Q200 372 70 336Z'],
                    encima: '<path d="M138 38H262V66H138Z" class="acento borde"/>' +
                        '<path d="M160 66 118 346 146 350 172 66ZM192 66 184 355 210 355 206 66ZM228 66 254 350 282 346 240 66Z" class="pliegue"/>' +
                        '<path d="M74 322Q200 358 326 322" class="ribete"/>' + boton(200, 52),
                    pinzas: [[154, 42], [246, 42]]
                };
            }
        },
        'vestido': {
            categoria: 'vestidos', nombre: 'Vestido', tallas: ['S', 'M', 'L'],
            dibujar: function () {
                return {
                    atras: '<path d="M158 62Q200 76 242 62L238 92Q200 104 162 92Z" class="adentro"/>',
                    tela: ['M150 60Q162 96 200 98T250 60L262 62Q254 112 274 128L256 190 320 384Q200 420 80 384L144 190 126 128Q146 112 138 62Z'],
                    encima: ambos('<path d="M250 62 246 34H258L262 64Z" class="relleno borde"/>') +
                        '<path d="M146 178Q200 190 254 178L257 196Q200 208 143 196Z" class="acento borde"/>' +
                        '<path d="M168 203 128 396 152 400 180 204ZM220 204 248 400 274 396 232 202Z" class="pliegue"/>' + '<path d="M83 374Q200 410 317 374" class="ribete fino"/>',
                    pinzas: [[144, 42], [254, 42]]
                };
            }
        },
        'overol': {
            categoria: 'vestidos', nombre: 'Overol', tallas: ['S', 'M', 'L', 'XL'],
            dibujar: function () {
                return {
                    tela: ['M154 92H246L256 170 284 186 300 406H222L200 270 178 406H100L116 186 144 170Z'],
                    encima: ambos('<path d="M222 96 248 34H264L240 100Z" class="relleno borde"/><circle cx="231" cy="106" r="7" class="metal"/>' + puntada('M240 198Q246 226 284 230M226 394H296')) +
                        linea('M117 190Q200 200 283 190M200 196V270') + puntada('M158 98H242M120 197Q200 207 280 197') +
                        '<path d="M172 120h56v44l-28 10-28-10z" class="relleno borde"/>' + puntada('M176 127h48'),
                    pinzas: [[145, 42], [255, 42]]
                };
            }
        },
        'tenis': {
            categoria: 'zapatos', nombre: 'Tenis', tallas: ['36', '38', '40', '42', '44'], calzado: true,
            dibujar: function () {
                return {
                    tela: ['M52 168Q66 150 84 160 104 172 124 150L154 138Q178 190 250 206 322 216 332 256L330 272H54Q42 220 52 168Z'],
                    encima: '<path d="M48 262H334Q344 276 336 296 330 304 310 304H72Q46 304 44 286Z" class="suela borde"/><path d="M46 280H338" class="linea"/>' +
                        '<path d="M262 208Q326 218 332 258L330 264H262Q244 240 262 208Z" class="acento borde"/><path d="M50 172Q62 160 76 164L86 262H50Q42 220 50 172Z" class="acento borde"/>' +
                        '<path d="M104 262Q150 196 206 246 160 226 138 262Z" class="tercero"/><path d="M126 150 154 136 196 196 172 206Z" class="relleno borde"/>' +
                        '<path d="M130 160 166 152M142 176 180 168M156 194 196 186" class="cordon"/>' + puntada('M92 172 100 256'),
                    talon: [58, 166], k: 0.98, x: 146
                };
            }
        },
        'botin': {
            categoria: 'zapatos', nombre: 'Botín', tallas: ['36', '38', '40', '42', '44'], calzado: true,
            dibujar: function () {
                return {
                    tela: ['M72 92Q116 104 160 90L168 168Q196 196 258 206 320 214 330 254V272H64Q58 180 72 92Z'],
                    encima: '<path d="M58 264H334Q342 278 336 290H158V304H62Q54 284 58 264Z" class="suela borde"/><path d="M72 90Q116 104 161 88L163 108Q116 122 70 110Z" class="acento borde"/>' +
                        '<path d="M96 112 92 190H140L146 110Z" class="tercero"/>' + linea('M100 118 97 186M110 119 108 187M120 119 119 187M130 118 130 187M140 115 138 186') +
                        linea('M262 208Q240 236 258 264') + puntada('M254 209Q232 236 250 264M72 232Q130 222 166 180') + '<path d="M66 108 60 72H90L88 106Z" class="acento borde"/>',
                    talon: [75, 78], k: 0.74, x: 178
                };
            }
        },
        'mocasin': {
            categoria: 'zapatos', nombre: 'Mocasín', tallas: ['36', '38', '40', '42', '44'], calzado: true,
            dibujar: function () {
                return {
                    tela: ['M58 184Q80 168 110 190 146 214 186 176 260 196 306 216 336 230 334 268L330 276H60Q48 226 58 184Z'],
                    atras: '<path d="M60 184Q116 162 186 176 150 216 110 192 80 170 60 184Z" class="adentro"/>',
                    encima: '<path d="M56 268H336Q342 282 334 290H136V302H60Q52 284 56 268Z" class="suela borde"/>' +
                        '<path d="M170 188Q202 212 190 268H222Q238 218 206 182L186 175Z" class="acento borde"/>' + '<path d="M194 214h22v9h-22z" class="adentro"/>' +
                        puntada('M232 196Q300 208 318 240M66 196 72 262') + linea('M228 190Q304 202 326 244'),
                    talon: [60, 186], k: 1, x: 130
                };
            }
        },
        'caites': {
            categoria: 'zapatos', nombre: 'Caites', tallas: ['35', '36', '37', '38', '39'],
            dibujar: function () {
                return {
                    atras: '<path d="M72 130Q70 46 116 44T160 130" class="asa"/>',
                    tela: ['M74 112Q84 82 116 82T158 112Q166 160 162 210 174 270 168 318 156 376 108 372 62 364 62 306 64 262 74 214 66 160 74 112Z'],
                    encima: '<path d="M62 240Q116 262 170 250L170 282Q116 296 62 272Z" class="acento borde"/><path d="M63 290 160 214 168 240 72 330Z" class="tercero borde"/><path d="M76 206 170 292 166 324 66 232Z" class="acento borde"/>' +
                        '<path d="M70 134Q116 150 163 134L163 154Q116 170 72 154Z" class="acento borde"/><rect x="142" y="134" width="18" height="22" rx="3" class="metal"/>',
                    copia: 'translate(168 0)', pinzas: [[116, 44], [284, 44]]
                };
            }
        },
        'gorra': {
            categoria: 'accesorios', nombre: 'Gorra', tallas: ['Única'],
            dibujar: function () {
                return {
                    tela: ['M98 232Q92 92 200 84 308 92 302 232 200 204 98 232Z'],
                    encima: '<path d="M98 230Q200 200 302 230 336 262 326 288 200 238 74 288 64 262 98 230Z" class="acento borde"/>' + linea('M200 84V214M200 84Q146 130 142 218M200 84Q254 130 258 218') +
                        puntada('M86 270Q200 222 314 270M90 256Q200 208 310 256') + '<ellipse cx="200" cy="83" rx="13" ry="6" class="acento borde"/><circle cx="150" cy="130" r="4" class="adentro"/><circle cx="250" cy="130" r="4" class="adentro"/>' +
                        '<path d="M174 138h52v42h-52z" class="tercero borde"/><path d="M180 172 194 150 202 160 208 154 220 172Z" class="relleno"/>' +
                        '<path d="M194 80Q186 50 200 38T206 80" class="cordon"/>',
                    pinzas: [[200, 40]]
                };
            }
        },
        'gorro': {
            categoria: 'accesorios', nombre: 'Gorro tejido', tallas: ['Única'],
            dibujar: function () {
                return {
                    tela: ['M106 250Q98 104 200 98 302 104 294 250Z'],
                    encima: '<path d="M96 238H304Q310 270 302 302H98Q90 270 96 238Z" class="acento borde"/>' + linea(nums(112, 288, 11).map(function (x) { return 'M' + x + ' 242V298'; }).join('')) +
                        '<circle cx="200" cy="76" r="33" class="tercero borde"/>' + linea('M184 62 190 78M206 54 204 72M220 68 210 80M184 90 196 84M214 94 206 86M200 48 198 62'),
                    pinzas: [[200, 46]]
                };
            }
        },
        'bufanda': {
            categoria: 'accesorios', nombre: 'Bufanda', tallas: ['Única'],
            dibujar: function () {
                return {
                    tela: ['M206 34H278L286 300H212Z', 'M132 32H216Q222 40 218 60L212 372H130L126 60Q124 40 132 32Z'],
                    encima: '<path d="M126 344H213L212 372H130ZM212 276H285L286 300H212Z" class="acento borde"/>' +
                        '<path d="' + nums(134, 210, 11).map(function (x) { return 'M' + x + ' 372V402'; }).join('') + nums(218, 284, 11).map(function (x) { return 'M' + x + ' 300V328'; }).join('') + '" class="fleco"/>',
                    pinzas: [[152, 38], [250, 38]]
                };
            }
        },
        'calcetas': {
            categoria: 'accesorios', nombre: 'Calcetas', tallas: ['S', 'M', 'L'],
            dibujar: function () {
                var c = 'M100 60H170V230Q172 252 190 268L224 296Q240 320 220 340 198 356 176 340L116 296Q98 280 100 250Z';
                var d = '<path d="M98 36H172V70H98Z" class="acento borde"/>' + linea(nums(108, 166, 9).map(function (x) { return 'M' + x + ' 39V67'; }).join('')) +
                    '<path d="M100 232Q126 238 138 262 134 290 116 296 98 280 100 250Z" class="acento borde"/><path d="M196 273 224 296Q240 320 220 340 198 356 176 340L168 334Q196 314 196 273Z" class="acento borde"/>';
                return { tela: [c], encima: d, copia: 'translate(106 8)', pinzas: [[135, 40], [241, 46]] };
            }
        },
        'bolsa': {
            categoria: 'accesorios', nombre: 'Bolsa de tela', tallas: ['Única'], estampa: true,
            dibujar: function () {
                return {
                    atras: '<path d="M150 162Q146 42 200 38T250 162" class="asa atras"/>',
                    tela: ['M98 156H302L314 384Q200 394 86 384Z'],
                    encima: '<path d="M98 156H302L303 180H97Z" class="relleno borde"/>' + puntada('M98 175H302') + '<path d="M138 190Q136 46 200 40T262 190" class="asa"/>' + ambos('<path d="M252 182h20v28h-20z" class="acento borde"/>'),
                    pinzas: [[200, 42]], estampaY: 286, estampaK: 1.05
                };
            }
        },
        'mochila': {
            categoria: 'accesorios', nombre: 'Mochila', tallas: ['Única'],
            dibujar: function () {
                return {
                    atras: '<path d="M172 96Q168 44 200 40T228 96" class="asa"/>',
                    tela: ['M104 190Q104 88 200 86T296 190L304 358Q304 382 280 382H120Q96 382 96 358Z'],
                    encima: '<path d="M116 250H284V346Q284 362 268 362H132Q116 362 116 346Z" class="acento borde"/><path d="M116 268H284" class="zipper"/><path d="M252 264h8v22h-8z" class="metal"/>' +
                        '<path d="M112 186Q114 108 200 106T288 186" class="zipper"/><path d="M176 150h48v34h-48z" class="tercero borde"/>' + puntada('M124 354H276M180 155h40') + ambos('<path d="M296 200 322 250 318 340 303 330Z" class="relleno borde"/>'),
                    pinzas: [[200, 44]]
                };
            }
        }
    };

    /* ---------- Gancho de madera ---------- */
    function gancho(x, y) {
        return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-7-20H-1L0 22H-5Z" fill="#d9a566"/><path d="M7-20H1L0 22H5Z" fill="#c08a4b"/><rect x="-8" y="-4" width="16" height="5" rx="1.5" fill="#6b7480"/></g>';
    }

    /* ---------- Prenda completa, sin lazo ---------- */
    function grupo(p) {
        var tipo = TIPOS[p.tipo];
        if (!tipo) { return ''; }
        var id = 'p' + (++contador);
        var a = p.color, b = p.color2 || mezclar(a, '#ffffff', 0.6), c = p.color3 || mezclar(b, '#1d2733', 0.25);
        var borde = mezclar(a, '#141b26', luz(a) > 0.82 ? 0.38 : 0.5);
        var d = tipo.dibujar();
        var defs = '', tela = a, patron = PATRONES[p.patron];
        if (patron) {
            var m = patron(a, b, c);
            defs += '<pattern id="' + id + 't" width="' + m[0] + '" height="' + m[1] + '" patternUnits="userSpaceOnUse"' + (tipo.calzado ? ' patternTransform="scale(.7)"' : '') + '>' + m[2] + '</pattern>';
            tela = 'url(#' + id + 't)';
        }
        defs += '<linearGradient id="' + id + 's" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#0b1220" stop-opacity="0"/><stop offset="1" stop-color="#0b1220" stop-opacity=".24"/></linearGradient>';

        function pieza(ruta) {
            return '<path d="' + ruta + '" fill="' + tela + '"/><path d="' + ruta + '" fill="url(#' + id + 's)" class="borde"/>';
        }
        var cuerpo = d.atras || '';
        (d.acento || []).forEach(function (r) { cuerpo += ambos('<path d="' + r + '" class="acento borde"/>'); });
        d.tela.forEach(function (r, i) {
            // La primera pieza es la manga (va de los dos lados); la última, el puño
            var doble = (i === 0 && d.mangas) || (i === d.tela.length - 1 && d.extras);
            cuerpo += doble ? ambos(pieza(r)) : pieza(r);
        });
        if (p.estampa && tipo.estampa && ESTAMPAS[p.estampa]) {
            cuerpo += '<g transform="translate(200 ' + (d.estampaY || 190) + ') scale(' + (d.estampaK || 1) + ')">' + ESTAMPAS[p.estampa](b, c) + '</g>';
        }
        cuerpo += d.encima || '';
        if (d.copia) { cuerpo = '<g transform="' + d.copia + '">' + cuerpo + '</g>' + cuerpo; }

        var pinzas = d.pinzas;
        if (tipo.calzado) {
            // Los zapatos cuelgan en par, cada uno prensado del talón
            var t = d.talon, zapato = '<g transform="translate(' + d.x + ' 44) rotate(78) scale(' + d.k + ') translate(' + -t[0] + ' ' + -t[1] + ')">' + cuerpo + '</g>';
            cuerpo = ambos(zapato);
            pinzas = [[d.x, 42], [400 - d.x, 42]];
        }
        var suela = luz(a) > 0.82 && luz(b) > 0.7 ? '#c9a77c' : '#f7f4ec';
        if (p.tipo === 'botin' || p.tipo === 'mocasin') { suela = '#4a3428'; }
        var estilo = '--a:' + a + ';--b:' + b + ';--c:' + c + ';--o:' + borde + ';--s:' + suela + ';--h:' + (p.hilo || mezclar(a, luz(a) > 0.55 ? '#141b26' : '#ffffff', 0.45));
        return '<g class="prenda-svg" style="' + estilo + '"><defs>' + defs + '</defs>' + cuerpo + pinzas.map(function (q) { return gancho(q[0], q[1]); }).join('') + '</g>';
    }

    /* ---------- Estilos internos (van una vez por SVG) ---------- */
    var CSS = '.prenda-svg path,.prenda-svg circle,.prenda-svg rect,.prenda-svg ellipse{stroke-linejoin:round}' +
        '.prenda-svg .borde{stroke:var(--o);stroke-width:2.5}.prenda-svg .relleno{fill:var(--a)}.prenda-svg .acento{fill:var(--b)}.prenda-svg .tercero{fill:var(--c)}' +
        '.prenda-svg .adentro{fill:var(--o)}.prenda-svg .suela{fill:var(--s)}' +
        '.prenda-svg .linea{fill:none;stroke:var(--o);stroke-width:2;opacity:.55}.prenda-svg .puntada{fill:none;stroke:var(--h);stroke-width:2;stroke-dasharray:6 4}' +
        '.prenda-svg .boton{fill:var(--b);stroke:var(--o);stroke-width:2}.prenda-svg .metal{fill:#d9dde2;stroke:#6b7480;stroke-width:1.5}' +
        '.prenda-svg .ribete{fill:none;stroke:var(--b);stroke-width:10}.prenda-svg .ribete.fino{stroke-width:5}.prenda-svg .ribete.grueso{stroke-width:17}' +
        '.prenda-svg .zipper{fill:none;stroke:#59636f;stroke-width:6;stroke-dasharray:3 2}.prenda-svg .cordon{fill:none;stroke:var(--b);stroke-width:6;stroke-linecap:round}' +
        '.prenda-svg .bordado{fill:none;stroke:var(--b);stroke-width:2.5;stroke-dasharray:5 3}.prenda-svg .pliegue{fill:#0b1220;opacity:.13}.prenda-svg .lavado{fill:#fff;opacity:.17}' +
        '.prenda-svg .asa{fill:none;stroke:var(--b);stroke-width:13}.prenda-svg .asa.atras{opacity:.7}.prenda-svg .fleco{fill:none;stroke:var(--b);stroke-width:5;stroke-linecap:round}';

    function escapar(t) {
        return String(t).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; });
    }

    /* ---------- SVG para las fichas: el lazo cruza de orilla a orilla ---------- */
    var LAZO = 'M-800 30Q-600 46-400 30Q-200 46 0 30Q200 46 400 30Q600 46 800 30Q1000 46 1200 30';
    function ficha(p, opciones) {
        opciones = opciones || {};
        return '<svg viewBox="0 0 400 440" role="img" aria-label="' + escapar(p.nombre) + '" xmlns="http://www.w3.org/2000/svg">' +
            (opciones.css ? '<style>' + CSS + '</style>' : '') +
            '<path d="' + LAZO + '" fill="none" stroke="#f9f6ee" stroke-width="4"/><path d="' + LAZO + '" transform="translate(0 2.5)" fill="none" stroke="#1d2733" stroke-opacity=".3" stroke-width="1.5"/>' +
            grupo(p) + '</svg>';
    }

    var api = { PAREDES: PAREDES, PATRONES: PATRONES, ESTAMPAS: ESTAMPAS, TIPOS: TIPOS, CSS: CSS, grupo: grupo, ficha: ficha, escapar: escapar };
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; } else { raiz.Dibujo = api; }
})(typeof window !== 'undefined' ? window : this);
