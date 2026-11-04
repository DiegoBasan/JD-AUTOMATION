/* Pendientes de la lista suelta de la página JOHN DEERE AUTOMATION en Notion (aún no estaban en el calendario).
   "hoy" = 3 nov (última edición de la página), "miércoles" = 4 nov, "jueves" = 5 nov, "lunes 9", "martes 10".
   Los que no tenían fecha se programaron a partir del 5 nov como propuesta (se mueven desde la app). */
const P = (a, s, e, t, st = 'pendiente', x = {}) => ({a, s, e: e || s, t, st, ...x});

export const LISTA = [
  // ---- con fecha en la nota ----
  {id:'l01', t:'Firmas MOC Infurrowlk', line:'infurrow', prio:'alta', ph:[P('docs','2026-11-03','','Conseguir firmas del MOC')], note:'Infurrow · ELK · Kasalis. Después: cerrar MOC.'},
  {id:'l02', t:'Desviación exceso DELO ELK', line:'elk', prio:'alta', ph:[P('docs','2026-11-03','','Desviación por exceso de DELO'), P('seguimiento','2026-11-04','','Ver con Panduro')]},
  {id:'l03', t:'Curso Workday', line:'general', prio:'alta', ph:[P('curso','2026-11-03','','Curso en Workday')]},
  {id:'l04', t:'Seguimiento PO válvulas VHS', line:'general', prio:'alta', ph:[P('seguimiento','2026-11-04','','Seguimiento PO válvulas VHS')], note:'Viene del proyecto de la válvula despresurizadora.'},
  {id:'l05', t:'PO nivel Kasalis', line:'kasalis', prio:'alta', ph:[P('compras','2026-11-04','','PO del nivel Kasalis'), P('seguimiento','2026-11-04','','Seguimiento PO nivel Kasalis')]},
  {id:'l06', t:'Correo importación spare pallets', line:'general', prio:'media', ph:[P('correo','2026-11-04','','Correo de importación de spare pallets')]},
  {id:'l07', t:'Pallet interposer reparados', line:'general', prio:'media', ph:[P('implementacion','2026-11-05','','Pallet de interposers reparados')]},
  {id:'l08', t:'Correo reparación de tablillas', line:'general', prio:'media', ph:[P('correo','2026-11-09','','Correo de reparación de tablillas')]},
  {id:'l09', t:'Recolección interposer reparados', line:'general', prio:'media', ph:[P('seguimiento','2026-11-10','','Recolección de interposers reparados')]},
  // ---- toggle "Today" ----
  {id:'l10', t:'Poner tapete Infurrow', line:'infurrow', prio:'alta', ph:[P('implementacion','2026-11-04','','Poner tapete')]},
  {id:'l11', t:'Mandar a Javi spare Kasalis', line:'kasalis', prio:'alta', ph:[P('correo','2026-11-04','','Mandar spare Kasalis a Javi')]},
  {id:'l12', t:'Buscar válvulas LOTO', line:'general', prio:'media', ph:[P('compras','2026-11-05','','Buscar válvulas LOTO')]},
  // ---- ingeniería (sin fecha → propuesta) ----
  {id:'l13', t:'Corregir problemas de conexión de cámara', line:'general', prio:'alta', ph:[P('soporte','2026-11-05','2026-11-06','Diagnóstico y corrección')]},
  {id:'l14', t:'Moisture: posiciones y atornillado', line:'gecko', prio:'alta', ph:[P('soporte','2026-11-06','','Arreglar posiciones y atornillado (ST05)')]},
  {id:'l15', t:'Lens adapter Moose: pieza en hold al inicio del flujo', line:'moose', prio:'alta', ph:[P('desarrollo','2026-11-09','2026-11-11','Integrar validación de pieza en hold al inicio del flujo')]},
  {id:'l16', t:'Alarma estaciones Gecko: inicializar ejes', line:'gecko', prio:'media', ph:[P('desarrollo','2026-11-12','2026-11-13','Alarma para inicializar ejes')]},
  {id:'l17', t:'How-to: teach con XGX', line:'general', prio:'baja', ph:[P('docs','2026-11-17','','How-to de teach con XGX')]},
  {id:'l18', t:'Conseguir simulador XGX', line:'general', prio:'baja', ph:[P('seguimiento','2026-11-09','','Conseguir simulador XGX')]},
  {id:'l19', t:'Conseguir simulador Keyence VS', line:'general', prio:'baja', ph:[P('seguimiento','2026-11-09','','Conseguir simulador Keyence VS')]},
  {id:'l20', t:'Drivers National Instruments', line:'general', prio:'media', ph:[P('seguimiento','2026-11-05','','Seguimiento con IT')], note:'En Notion: "IT: instalar National Instruments" (mensaje enviado 13 oct).'},
  // ---- etiquetadora / inventarios ----
  {id:'l21', t:'Etiquetadora en sistema de inventarios', line:'general', prio:'media', ph:[P('compras','2026-11-05','','Pedir cartucho de etiquetadora'), P('vstudio','2026-11-16','2026-11-20','Implementar etiquetadora en el sistema de inventarios')], note:'En Notion también: "Integrar sistema de inventarios con etiquetadora" (26 oct) y drivers con IT.'},
  {id:'l22', t:'Ordenar toda la gaveta y registrar todo', line:'general', prio:'baja', ph:[P('soporte','2026-11-13','','Ordenar y registrar')]},
  {id:'l23', t:'Ordenar las golden de todo', line:'general', prio:'baja', ph:[P('soporte','2026-11-20','','Ordenar golden samples')]},
  // ---- compras / accesos ----
  {id:'l24', t:'Comprar brocas y machuelos', line:'general', prio:'media', ph:[P('compras','2026-11-06','','Brocas y machuelos')]},
  {id:'l25', t:'Comprar tornillos', line:'general', prio:'media', ph:[P('compras','2026-11-06','','Tornillos')]},
  {id:'l26', t:'Auditoría EHS y safety devices · ELK', line:'elk', prio:'alta', ph:[P('docs','2026-11-10','2026-11-11','Auditoría LOTO / safety devices')], note:'Rotación mensual: noviembre = ELK.'},
  {id:'l27', t:'Acceso a carpeta', line:'general', prio:'media', ph:[P('seguimiento','2026-11-05','','Acceso a carpeta')]},
  {id:'l28', t:'Acceso a JDOC', line:'general', prio:'media', ph:[P('seguimiento','2026-11-05','','Acceso a JDOC')], note:'En Notion: "Acceso a JDOC" en proceso desde 7 sep.'},
  {id:'l29', t:'Cuenta y drivers en PC ISO 7', line:'general', prio:'media', ph:[P('soporte','2026-11-10','','Cuenta y drivers')]},
  // ---- proyectos de varias fases ----
  {id:'l30', t:'Diseño pallet interposers (diferentes modelos)', line:'general', prio:'media', ph:[
      P('diseno','2026-11-11','2026-11-13','Diseño por modelo'),
      P('impresion','2026-11-16','2026-11-17','Impresión 3D'),
      P('implementacion','2026-11-18','2026-11-19','Implementar en línea')]},
  {id:'l31', t:'Lock pallet Moose (maquinado)', line:'moose', prio:'alta', ph:[
      P('diseno','2026-11-05','2026-11-09','Finalizar diseño maquinado'),
      P('docs','2026-11-10','2026-11-11','Planos de piezas maquinadas'),
      P('implementacion','2026-11-12','2026-11-13','Validación de atoramiento en todos los pallets'),
      P('docs','2026-11-16','','Liberación del proyecto')], note:'Sigue del pallet lock de septiembre / octubre.'},
  {id:'l32', t:'Sistema de inventarios en app', line:'general', prio:'baja', ph:[P('desarrollo','2026-11-23','2026-11-27','Versión app del sistema de inventarios')]},
].map(it => ({src:'lista', ...it}));

/* Post-its iniciales, sacados de la misma página (sin teléfonos, rutas ni claves). */
export const NOTAS = [
  {id:'pn1', c:'yellow', t:'Auditoría LOTO del mes', b:'Jul Gecko · Ago Scorpion · Sep Moose · Oct Infurrow · Nov ELK · Dic Gecko · Ene Scorpion · Feb Moose · Mar Infurrow', rot:true},
  {id:'pn2', c:'blue', t:'Pasos para un MOC', b:'1. Formato MOC [N. documento]\n2. En paralelo: RA, MRA, PSSR, layout\n3. Correo para que asignen a alguien\n4. EHS revisa → número de MOC\n5. Etapas + un PSSR por etapa\n6. 1ª etapa abre acción en EHSIP\n7. EHS valida → se cierra la acción\n8. Firmas\nDespués: declaración, placard, 5 steps LOTO, estudio ergonómico y correo para agendar validación de máquina segura.'},
  {id:'pn3', c:'green', t:'Inventario spare parts', b:'Final: pistones, mangueras, conectores L, tornillos, valeros, fixtura que toca la cámara\nGecko: cable cámaras, cable servos, aro lámpara cámara, torque, sensores de herradura, cortinas de seguridad\n(Claudio hace el Excel)'},
  {id:'pn4', c:'pink', t:'Docs para revalidar máquina', b:'Manual del fabricante · personal capacitado en LOTO · número de MOC · placard · declaración de máquina segura · estudio ergonómico · evaluación de EPP · instrucción de trabajo / ayuda visual'},
  {id:'pn5', c:'purple', t:'Pendiente de revisar', b:'ARMI estación ELK\nFDS (functional design scope): respuesta al SOW del proveedor a Jabil\nPayares y Gabo por parte de PCBA'},
];
