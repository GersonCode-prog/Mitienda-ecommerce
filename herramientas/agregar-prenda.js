#!/usr/bin/env node
/* Agrega una prenda a datos/prendas.js después de revisarla.

   node herramientas/agregar-prenda.js --estado
       Dice si ya hay prenda de hoy, qué se publicó últimamente y qué valores se pueden usar.
   node herramientas/agregar-prenda.js nueva.json --revisar --vista vista.svg
       Revisa la prenda y guarda el dibujo, sin tocar el catálogo.
   node herramientas/agregar-prenda.js nueva.json
       Revisa la prenda y la agrega con la fecha de hoy (hora de Guatemala). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Dibujo = require('../js/dibujo.js');

const ARCHIVO = path.join(__dirname, '..', 'datos', 'prendas.js');
const codigo = fs.readFileSync(ARCHIVO, 'utf8');
const caja = {};
vm.runInNewContext(codigo, caja);
const prendas = caja.PRENDAS;
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date());
const args = process.argv.slice(2);
const deHoy = prendas.find(p => p.fecha === hoy);

const normal = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = t => normal(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const distancia = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const recientes = n => prendas.slice(-n);

if (args.includes('--estado')) {
    const usos = {};
    Object.keys(Dibujo.TIPOS).forEach(t => { usos[t] = 0; });
    prendas.forEach(p => { usos[p.tipo]++; });
    console.log(JSON.stringify({
        hoy,
        prendaDeHoy: deHoy ? deHoy.nombre : null,
        totalDePrendas: prendas.length,
        ultimas: recientes(10).map(p => `${p.fecha} ${p.nombre} (${p.tipo}, ${p.patron}, ${p.color}, pared ${p.pared}, Q${p.precio})`),
        nombresUsados: prendas.map(p => p.nombre),
        tiposPorUso: Object.entries(usos).sort((a, b) => a[1] - b[1]).map(([t, n]) => `${t}: ${n}`),
        tiposNoPermitidosHoy: recientes(6).map(p => p.tipo),
        paredNoPermitidaHoy: recientes(1).map(p => p.pared),
        patrones: Object.keys(Dibujo.PATRONES),
        paredes: Dibujo.PAREDES,
        estampas: Object.keys(Dibujo.ESTAMPAS),
        tiposConEstampa: Object.keys(Dibujo.TIPOS).filter(t => Dibujo.TIPOS[t].estampa)
    }, null, 2));
    process.exit(0);
}

if (!args[0] || args[0].startsWith('--')) {
    console.error('Falta el archivo JSON de la prenda.');
    process.exit(1);
}
const n = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const errores = [];
const pedir = (ok, mensaje) => { if (!ok) { errores.push(mensaje); } };
const esColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const CAMPOS = ['nombre', 'tipo', 'patron', 'color', 'color2', 'color3', 'estampa', 'pared', 'precio', 'descripcion', 'foto'];

Object.keys(n).forEach(k => pedir(CAMPOS.includes(k), `Campo desconocido: ${k}`));
const tipo = Dibujo.TIPOS[n.tipo];
pedir(typeof n.nombre === 'string' && n.nombre.length >= 4 && n.nombre.length <= 30, 'El nombre debe tener entre 4 y 30 letras.');
pedir(typeof n.nombre !== 'string' || !prendas.some(p => p.id === slug(n.nombre)), 'Ya existe una prenda con ese nombre.');
pedir(tipo, `Tipo no válido: ${n.tipo}`);
pedir(!recientes(6).some(p => p.tipo === n.tipo), 'Ese tipo ya salió en los últimos 6 días.');
pedir(n.patron in Dibujo.PATRONES, `Patrón no válido: ${n.patron}`);
pedir(esColor(n.color) && esColor(n.color2) && (n.color3 === undefined || esColor(n.color3)), 'Los colores van como #rrggbb; color y color2 son obligatorios.');
pedir(n.pared in Dibujo.PAREDES, `Pared no válida: ${n.pared}`);
pedir(recientes(1)[0].pared !== n.pared, 'La pared es igual a la de la última prenda.');
pedir(Number.isInteger(n.precio) && n.precio >= 25 && n.precio <= 600, 'El precio debe ser un entero entre 25 y 600 quetzales.');
pedir(typeof n.descripcion === 'string' && n.descripcion.length >= 40 && n.descripcion.length <= 140, 'La descripción debe tener entre 40 y 140 letras.');
pedir(n.estampa === undefined || (tipo && tipo.estampa && n.estampa in Dibujo.ESTAMPAS), 'Esa estampa no existe o el tipo no lleva estampa.');
if (esColor(n.color) && esColor(n.color2)) {
    pedir(distancia(n.color, n.color2) >= 70, 'color y color2 se parecen demasiado.');
    if (Dibujo.PAREDES[n.pared]) { pedir(distancia(n.color, Dibujo.PAREDES[n.pared].pared) >= 75, 'La prenda se pierde contra la pared: cambia la pared o el color.'); }
}
if (errores.length) {
    console.error('No se agregó la prenda:\n- ' + errores.join('\n- '));
    process.exit(1);
}

const vista = args.indexOf('--vista');
if (vista >= 0) {
    const fondo = `<rect width="400" height="440" fill="${Dibujo.PAREDES[n.pared].pared}"/>`;
    fs.writeFileSync(args[vista + 1], Dibujo.ficha(n, { css: true }).replace('</style>', '</style>' + fondo).replace('<svg ', '<svg width="800" height="880" '));
    console.log('Dibujo guardado en ' + args[vista + 1]);
}
if (args.includes('--revisar')) {
    console.log('La prenda está bien.');
    process.exit(0);
}
if (deHoy) {
    console.error(`Ya hay prenda de hoy (${hoy}): ${deHoy.nombre}.`);
    process.exit(2);
}

const lista = { id: slug(n.nombre), fecha: hoy };
CAMPOS.forEach(k => { if (n[k] !== undefined) { lista[k] = n[k]; } });
const inicio = codigo.slice(0, codigo.indexOf('var PRENDAS'));
fs.writeFileSync(ARCHIVO, inicio + 'var PRENDAS = [\n' + prendas.concat(lista).map(p => '  ' + JSON.stringify(p)).join(',\n') + '\n];\n');
console.log(`Agregada: ${n.nombre} (${hoy}). Ya son ${prendas.length + 1} prendas.`);
