type Guide = {
  id: string;
  title: string;
  purpose: string;
  steps: string[];
  required?: string;
  cases?: string;
  resource?: { href: string; label: string };
  screenshot?: string;
};

export const trainingGroups: { title: string; guides: Guide[] }[] = [
  {
    title: "Fletes particulares",
    guides: [
      {id:"invitados-flete",title:"Coordinar un flete a distancia",purpose:"Enviar o recibir bultos sin que los contactos tengan una cuenta.",steps:[
        "En Envíos particulares indicá los domicilios, quién entrega y quién recibe. Verificá los teléfonos, el vehículo y la tarifa antes de pagar.",
        "Cuando se asigne el fletero, entrá en Mis envíos y compartí el enlace de retiro. El destinatario recibe de vos un enlace diferente cuando la carga esté en viaje.",
        "Elegí WhatsApp, copiar o compartir desde tu equipo. Revisá el nombre y los últimos cuatro dígitos. Si te equivocaste, desactivá los enlaces de esa etapa y generá uno nuevo.",
        "El remitente compara la selfie y el vehículo. Tras la llegada, registra la foto de carga. Si la toma el fletero, vos debés revisarla y aprobarla. Solo después corresponde mostrar el QR o código.",
        "Quien recibe revisa los bultos antes de confirmar. Ante daños, faltantes o identidad incorrecta, informá la incidencia y pedí ayuda. No compartas códigos por mensaje.",
        "Si hace falta volver, autorizá el cargo desde tu cuenta. Compartí el enlace de regreso con quien recibirá la devolución en origen. Se habilita un nuevo código al llegar."
      ],cases:"Si el contacto está sin conexión, llamalo cuando esté presente y comunicale el código disponible solo después de las mismas verificaciones. Si nadie puede confirmar, contactá a soporte."},
    ],
  },
  {
    title: "Primeros pasos",
    guides: [
      {
        id: "crear-cuenta",
        title: "Cómo crear una cuenta para comercios y profesionales",
        purpose:
          "Configurá tu cuenta, prepará tu perfil público y dejá listos los datos para cobrar.",
        steps: [
          "Entrá en Crear cuenta y seleccioná Soy Profesional/Comercio. Completá el registro y aceptá los términos y la política de privacidad.",
          "Si vas a vender comidas preparadas, marcá Soy un comercio gastronómico al registrarte con correo. Esa opción te permite publicar platos desde el panel de Productos.",
          "Abrí el correo de verificación. Si no lo encontrás, revisá la carpeta de correo no deseado. Después de verificar tu correo, iniciá sesión.",
          "Seleccioná un plan de suscripción para tu cuenta de comercio o profesional. Revisá qué incluye cada plan y confirmá tu elección para continuar con la configuración de tu cuenta.",
          "En Tus datos, revisá tu nombre y apellido. Agregá tu DNI y teléfono. En Dirección, guardá una dirección de entrega para continuar.",
          "En Datos comerciales, guardá el nombre del negocio, el CUIT/CUIL y la categoría de servicio. Verificá el CBU de cobro. La verificación fiscal en ARCA es opcional.",
          "En Perfil público, escribí y guardá una descripción que explique qué ofrecés y dónde atendés.",
          "En Identidad, podés ir al panel. Para comprar con esa cuenta, escaneá el QR de verificación y completá el proceso en el navegador con tu DNI y una foto de tu rostro.",
        ],
        required:
          "En el registro se pide nombre, apellido, correo, contraseña y su confirmación. Usá al menos 9 caracteres, una mayúscula, un número y un carácter especial, sin espacios. En el asistente, el DNI debe tener 7 u 8 dígitos y el teléfono al menos 8. El CUIT/CUIL tiene 11 dígitos y el CBU/CVU, 22.",
        cases:
          "Si ya tenés una cuenta como comprador, entrá en Suscripción para consultar los planes profesionales. Si vas a vender productos, configurá una sucursal antes de empezar a vender.",
        screenshot: "Registro y pasos para completar el perfil",
      },
      {
        id: "panel",
        title: "Panel",
        purpose: "Es el punto de entrada a las herramientas de tu cuenta.",
        steps: [
          "Revisá si hay verificaciones pendientes.",
          "Abrí la sección que necesitás desde el menú lateral.",
        ],
        cases:
          "Las opciones disponibles dependen del tipo de cuenta y, en algunos casos, del plan o de si administrás una flota.",
      },
    ],
  },
  {
    title: "Comercio y logística",
    guides: [
      {
        id: "ventas",
        title: "Ventas",
        purpose:
          "Gestioná pedidos de productos y servicios desde que se acredita el pago.",
        steps: [
          "Usá los filtros de fecha y sucursal para buscar una venta.",
          "Confirmá el pedido pagado. Para productos, marcá la preparación y luego que está listo para retirar según la modalidad de entrega.",
          "Para servicios, asigná el turno y registrá la realización con el código de entrega cuando corresponda.",
        ],
        cases:
          "Si hay un reclamo, abrí el detalle para consultar el estado y las acciones disponibles. Si la venta sigue pendiente de pago, esperá la acreditación antes de prepararla.",
      },
      {
        id: "envios",
        title: "Envíos y evidencia de despacho",
        purpose: "Registrá el despacho y mantené al comprador informado sobre la entrega.",
        steps: [
          "En el panel, entrá en Ventas y abrí el pedido. Revisá si se entrega por delivery o si el envío se acordó con el comprador.",
          "Cuando el paquete esté listo, subí una foto donde se vea cómo lo preparaste para despacharlo. Buscá Foto de evidencia del paquete en el detalle de la venta.",
          "Para envíos por acuerdo entre partes, confirmá la preparación y, con la foto guardada, usá Confirmar que ya se despachó cuando entregues el paquete al transporte.",
          "Después de confirmar el despacho acordado, completá Transporte Larga Distancia / Encomienda y elegí Guardar guía de transporte.",
          "Cuando el transporte entregue el producto, usá Confirmar que se entregó en la venta. Conservá el comprobante de recepción.",
          "El comprador debe confirmar la recepción después de recibir el producto. Si no lo hace, Sercio puede revisar el comprobante y programar la liberación de la liquidación si verifica la entrega.",
          "Para delivery, subí la foto antes de marcar que el paquete está listo para que lo retire el rider.",
        ],
        required:
          "La foto de evidencia es obligatoria para confirmar el despacho acordado o avisar que el paquete está listo para el rider. En los envíos por acuerdo entre partes, es obligatorio registrar la empresa de transporte y el número de seguimiento. Si el transporte ofrece una URL de seguimiento, también podés guardarla.",
      },
      {
        id: "liquidaciones",
        title: "Liquidaciones",
        purpose:
          "Consultá cuánto vas a cobrar, cuándo está prevista la acreditación y qué descuentos se aplicaron.",
        steps: [
          "Filtrá por fecha y sucursal.",
          "Abrí una liquidación para ver el monto neto, el detalle de los descuentos y su estado.",
          "Usá la opción de reporte para solicitar el informe con los filtros que necesitás.",
        ],
        cases:
          "Una liquidación cancelada no tiene fecha de acreditación. Si hay una devolución, revisá el detalle y los ajustes correspondientes.",
      },
      {
        id: "datos-comerciales",
        title: "Datos Comerciales",
        purpose:
          "Identificá al negocio, configurá su operación y registrá la cuenta donde vas a cobrar.",
        steps: [
          "Completá el nombre comercial, CUIT/CUIL y al menos una categoría de servicio. Guardá tus datos. Si necesitás cargar tus datos fiscales para las facturas de Sercio, podés verificarlos en ARCA.",
          "En Datos de Cobro, ingresá y verificá el CBU/CVU de una cuenta cuya titularidad coincida con el CUIT verificado.",
          "En Operaciones, indicá si tenés local al público. Si corresponde, ubicá el local en el mapa y guardá sus datos.",
        ],
        required:
          "Nombre comercial, CUIT/CUIL de 11 dígitos, categoría y verificación del CBU para completar el alta. Al declarar un local al público, guardá su dirección y ubicación.",
      },
      {
        id: "sucursales",
        title: "Sucursales",
        purpose:
          "Administrá los puntos de retiro y los lugares desde donde preparás y enviás pedidos.",
        steps: [
          "Sucursal principal. En Datos Comerciales → Operaciones, indicá que tenés local al público. Buscá la dirección en el mapa, verificá el pin y guardá. La dirección del comercio aparece en Sucursales como Sucursal Principal.",
          "Sucursales adicionales. En Sucursales, agregá un local. Completá el nombre y elegí el punto en el mapa para guardar sus coordenadas. Revisá calle, número, código postal, provincia y departamento.",
          "Para cada local, revisá el estado abierto o cerrado, la opción de retiro, el radio de entrega y la demora estimada en minutos. Activá Envíos propios si ese local usa personal de la empresa.",
          "Si usás impresión automática, activala en la sucursal correspondiente. Se aplica a los tickets de pedidos con pago realizado.",
        ],
        required:
          "Para una sucursal adicional, completá nombre, calle, número, código postal, ubicación válida, radio de entrega y demora estimada de al menos un minuto. Si elegís provincia, seleccioná su departamento o partido. Piso, departamento y teléfono de contacto son opcionales.",
        cases:
          "Si una sucursal cerrada ofrece delivery con riders propios y el checkout habilita esa modalidad, el envío queda programado para el día siguiente. El retiro en tienda sigue su propia coordinación. Fuera del radio, el comprador puede elegir retiro o acordar la entrega cuando esas opciones estén disponibles. Un radio de 0 desactiva los envíos desde el local.",
        screenshot:
          "Sucursal principal, formulario de sucursal y ubicación en el mapa",
      },
      {
        id: "reputacion",
        title: "Reputación y Score",
        purpose: "Consultá tu nivel, puntaje y progreso comercial.",
        steps: [
          "Revisá el nivel actual y cuánto falta para el siguiente.",
          "Consultá los indicadores del panel para identificar qué aspectos de la atención podés mejorar.",
        ],
      },
      {
        id: "denuncias",
        title: "Denuncias",
        purpose:
          "Consultá las denuncias vinculadas a tu actividad en la plataforma.",
        steps: [
          "Abrí la denuncia para leer el motivo y su estado.",
          "Seguí las indicaciones del detalle si hace falta aportar información o corregir una publicación.",
        ],
        cases:
          "Para un reclamo sobre una compra concreta, usá el detalle de la venta o de la compra.",
      },
      {
        id: "riders",
        title: "Riders y Fleteros",
        purpose:
          "Administrá repartidores, vehículos y documentación de tu flota.",
        steps: [
          "Registrá al rider y elegí si usa un vehículo propio o uno de la empresa.",
          "Si usa un vehículo de la empresa, asignale uno del listado. Si usa el suyo, cargá sus datos y los documentos que solicite el formulario.",
          "Consultá el estado de verificación antes de asignarle entregas.",
        ],
        cases:
          "El rider debe descargar Sercio Envíos. Con la documentación completa, la revisión puede demorar entre 24 y 48 horas.",
        resource: {
          href: "https://play.google.com/store/apps/details?id=app.sercio.shipments.sercio_app_shipments&hl=es_AR",
          label: "Descargar Sercio Envíos en Google Play",
        },
      },
      {
        id: "mapa-envios",
        title: "Mapa de Envíos",
        purpose:
          "Seguí las entregas activas y la ubicación que informa tu flota.",
        steps: [
          "Seleccioná un rider o envío activo.",
          "Consultá el estado, el trayecto y la llegada estimada cuando haya datos disponibles.",
        ],
        cases:
          "Si no aparece la posición, revisá que el rider esté conectado y que Sercio Envíos tenga permiso de ubicación.",
      },
      {
        id: "productos",
        title: "Productos",
        purpose:
          "Publicá tu catálogo y gestioná precios, stock, variantes y envíos.",
        steps: [
          "Buscá por EAN para reutilizar una ficha existente o creá una nueva.",
          "Completá los datos del producto, cargá sus imágenes y guardá el precio y stock.",
          "Si tiene talles, colores u otras características distintas, creá variantes. Revisá su precio, stock y EAN por separado.",
          "Revisá el stock por sucursal y configurá descuentos, cuotas o envío gratis según corresponda.",
          "Para cargar varios productos, usá Importar Excel. Descargá la plantilla con su instructivo, completá Productos y copiá los ID de Categorias y Subcategorias. Elegí la sucursal que recibirá el stock.",
          "Cada fila requiere un codigo único. Para una variante, codigo_padre identifica al principal del mismo archivo. Cada variante tiene precio y stock propios. Se admiten hasta 1000 filas por archivo .xlsx de 5 MB.",
          "Revisá el resultado de la importación. Si hay errores, no se crea ninguna fila: corregí el archivo y volvé a subirlo. Los códigos que ya se importaron se editan desde el catálogo.",
        ],
        required:
          "Al crear un producto, completá nombre, categoría, condición, precio, stock, peso y dimensiones. Ingresá el EAN o marcá que no tiene código de barras. Revisá los campos obligatorios que se muestran para tu categoría.",
        cases:
          "El precio de oferta se puede combinar con una promoción 2x1 o 3x2. Las unidades que se cobran se calculan al precio de oferta. Si la compra alcanza el mínimo para aplicar el precio mayorista, se aplica solo ese precio. El mínimo de compra para envío gratis es una política del comercio. El envío gratis individual se configura sobre los productos que elijas.",
      },
      {
        id: "productos-gastronomia",
        title: "Comidas y alimentos",
        purpose: "Publicá platos y configurá los sabores, condimentos y agregados que puede elegir el comprador.",
        steps: [
          "En el panel, entrá en Productos → Agregar Producto. En Comidas y alimentos podés filtrar los platos que ya publicaste.",
          "Elegí la categoría Comidas elaboradas y la subcategoría que corresponda, como Sushi, Helados, Viandas o Hamburguesas. Completá la ficha con el nombre, una descripción, fotos, precio, stock, peso y dimensiones del paquete. Si el plato no tiene código de barras, marcá esa opción.",
          "Guardá el plato y abrí Personalización desde su publicación. Agregá grupos como Sabores, Condimentos o Acompañamientos. Indicá un mínimo y un máximo de elecciones. Usá mínimo 0 para un grupo opcional y recargo 0 para las opciones incluidas en el precio.",
          "Si varios platos usan las mismas opciones, creá una lista compartida y elegí Usar en este plato. Cada plato conserva sus propios límites y recargos. Por ejemplo, podés usar la misma lista de sabores para el pote de 1 kg y para el pote de regalo, con límites distintos.",
          "Consultá las elecciones del comprador en el detalle de la venta antes de preparar el pedido. Si se agota una opción compartida, desactivala en la lista para retirarla de todos los platos vinculados.",
        ],
        cases:
          "Podés usar las promociones del catálogo para tus platos. Las comidas elaboradas se venden en un pago y la cancelación por arrepentimiento se restringe desde que empieza la preparación, incluido el envío en camino.",
      },
      {
        id: "servicios",
        title: "Servicios",
        purpose:
          "Publicá lo que ofrecés y configurá dónde se presta cada servicio.",
        steps: [
          "Creá el servicio con nombre, categoría y precio. Describí qué incluye.",
          "Revisá las ubicaciones donde lo ofrecés. Si habilitás cuotas sin interés, elegí el máximo de cuotas.",
          "Después de una venta, consultá el pedido en Ventas para coordinar o asignar el turno.",
        ],
        required: "Nombre, categoría y precio.",
      },
    ],
  },
  {
    title: "Compras",
    guides: [
      {
        id: "compras",
        title: "Compras",
        purpose: "Revisá el historial de pedidos, turnos y entregas.",
        steps: [
          "Abrí Ver detalle y seguimiento.",
          "Consultá el estado del pedido, el pago y la modalidad de entrega. Usá las acciones de devolución, reclamo o calificación cuando estén habilitadas.",
          "Si el envío se acordó con el comercio, entrá en Compras y elegí Confirmar recepción cuando tengas el producto. Si no llegó, pedí la cancelación por falta de entrega. Sercio puede revisar el comprobante y programar la liquidación si verifica que el producto llegó.",
        ],
        cases:
          "Para un retiro en tienda, revisá el aviso de que el pedido está listo. El plazo de retiro es de 30 días desde ese aviso.",
      },
      {
        id: "favoritos",
        title: "Favoritos",
        purpose: "Encontrá los productos, servicios y perfiles que guardaste.",
        steps: [
          "Tocá el corazón en la ficha que te interesa.",
          "Entrá en Favoritos para volver a verla o quitarla del listado.",
        ],
      },
      {
        id: "tarjetas",
        title: "Tarjetas",
        purpose: "Administrá las tarjetas guardadas en tu cuenta.",
        steps: [
          "En una compra con tarjeta compatible, elegí guardarla si la opción está disponible.",
          "Abrí Tarjetas para revisar o quitar los medios guardados.",
        ],
        cases:
          "Si todavía no tenés una tarjeta guardada, podés guardarla al hacer una compra compatible.",
      },
      {
        id: "carrito",
        title: "Carrito",
        purpose: "Revisá los artículos antes de pagar.",
        steps: [
          "Ajustá las cantidades disponibles o quitá artículos.",
          "Elegí las opciones de entrega y pago que se muestran para cada comercio.",
          "Revisá los datos de facturación, los costos y el total antes de confirmar.",
        ],
        cases:
          "Si un producto se queda sin stock o cambia su precio, revisá el carrito antes de intentar el pago.",
      },
    ],
  },
  {
    title: "Perfil, actividad y comunicación",
    guides: [
      {
        id: "perfil",
        title: "Perfil",
        purpose:
          "Mostrá a los clientes quién sos y cómo trabajás. Podés agregar fotos de tus trabajos, videos de presentación y los horarios en los que atendés.",
        steps: [
          "En Datos principales, cargá tu foto de perfil y una imagen de portada. Contá qué hacés, indicá tu especialidad y años de experiencia, y completá si tenés matrícula o atendés urgencias. Elegí Guardar cambios.",
          "En Horarios de atención, agregá los días y las franjas horarias en las que atendés. Elegí Guardar horarios.",
          "En Imágenes de presentación, elegí Agregar imagen. Podés seleccionar varias fotos a la vez para mostrar trabajos terminados o ejemplos de lo que ofrecés. Revisá la selección antes de subirla.",
          "En Videos de presentación, elegí Agregar video, seleccioná el archivo y escribí un título. Si querés, agregá una descripción. Revisá la vista previa y elegí Subir video.",
          "Usá Compartir Perfil para enviar el enlace a tus clientes o Generar Tarjeta QR para descargar una imagen con el código de tu perfil.",
        ],
        required:
          "Guardá una descripción para completar el alta profesional. Si subís un video, el archivo y el título son obligatorios. La descripción del video es opcional.",
        cases:
          "La carga de videos de presentación está disponible en los planes Básico y Premium. También podés editar el título y la descripción de un video publicado o eliminarlo.",
        screenshot:
          "Datos principales, horarios e imágenes y videos de presentación",
      },
      {
        id: "presupuestos",
        title: "Presupuestos",
        purpose: "Prepará cotizaciones y seguí su estado.",
        steps: [
          "En Crear Presupuesto, elegí el destinatario y detallá los conceptos y precios.",
          "En Ver Presupuestos, abrí el presupuesto para consultar su estado y las acciones disponibles.",
        ],
        cases:
          "Una cuenta compradora puede consultar presupuestos recibidos. La creación está disponible para profesionales.",
      },
      {
        id: "solicitudes",
        title: "Solicitudes",
        purpose:
          "Consultá las solicitudes de trabajo disponibles para tu cuenta.",
        steps: [
          "Abrí una solicitud para leer qué necesita el cliente y dónde.",
          "Si podés realizar el trabajo, respondé con los detalles que solicite el formulario.",
        ],
      },
      {
        id: "promociones",
        title: "Promociones",
        purpose:
          "Difundí beneficios de tu comercio y gestioná lo que ya publicaste.",
        steps: [
          "En Crear Promoción, describí el beneficio, su vigencia y las condiciones de uso.",
          "En Ver Todas, revisá las promociones publicadas y sus acciones disponibles.",
        ],
        cases:
          "Aclarale al cliente si el beneficio se aplica en el local físico u otro canal. Para cambiar el precio de compra en Sercio, configurá la oferta en Productos.",
      },
      {
        id: "promociones-bancarias",
        title: "Prom. Bancarias",
        purpose:
          "Consultá y gestioná los beneficios bancarios disponibles en tu sección.",
        steps: [
          "Revisá la entidad, el medio de pago y la vigencia.",
          "Antes de publicar o usar un beneficio, verificá el tope, los comercios alcanzados y sus condiciones.",
        ],
        cases:
          "Un beneficio bancario aplica en los canales y medios de pago indicados en sus condiciones.",
      },
      {
        id: "empleos",
        title: "Empleos",
        purpose: "Gestioná avisos laborales desde tu cuenta profesional.",
        steps: [
          "Creá el aviso con el puesto, la ubicación y los requisitos.",
          "Revisá los avisos publicados y la información que ven los postulantes.",
        ],
      },
      {
        id: "publicaciones",
        title: "Publicaciones",
        purpose:
          "Compartí novedades del comercio o de tu actividad profesional.",
        steps: [
          "Prepará el texto y agregá material visual cuando corresponda.",
          "Publicá y revisá cómo se muestra desde tu perfil.",
        ],
      },
      {
        id: "historias",
        title: "Historias",
        purpose: "Mostrá tus trabajos, productos o novedades en video.",
        steps: [
          "Elegí el video y completá los datos que pida el formulario.",
          "Esperá a que termine la carga y revisá cómo se muestra.",
        ],
      },
      {
        id: "referidos",
        title: "Referidos",
        purpose:
          "Compartí tu enlace de invitación y seguí el estado de tus referidos.",
        steps: [
          "Copiá tu enlace personal desde el panel.",
          "Revisá las condiciones y consultá el estado de las invitaciones.",
        ],
        cases:
          "Los beneficios se acreditan cuando se cumplen las condiciones del programa.",
      },
      {
        id: "mensajes",
        title: "Mensajes",
        purpose:
          "Respondé consultas y retomá conversaciones con clientes o comercios.",
        steps: [
          "Elegí una conversación en la bandeja y respondé.",
          "Para hablar sobre un pedido, abrí el chat desde el detalle de la venta o compra correspondiente.",
        ],
      },
      {
        id: "notificaciones",
        title: "Notificaciones",
        purpose:
          "Revisá avisos sobre pedidos, mensajes y actividad de tu cuenta.",
        steps: [
          "Abrí la notificación para consultar el detalle o ir a la sección relacionada.",
          "Marcá como leídos los avisos que ya revisaste.",
        ],
      },
    ],
  },
  {
    title: "Cuenta y soporte",
    guides: [
      {
        id: "suscripcion",
        title: "Suscripción",
        purpose: "Consultá o gestioná tu plan profesional.",
        steps: [
          "Revisá el plan actual y las opciones disponibles.",
          "Antes de confirmar un cambio o cancelación, revisá las condiciones y la vigencia que se muestran.",
        ],
      },
      {
        id: "configuracion",
        title: "Configuración",
        purpose:
          "Actualizá los datos de tu cuenta, las direcciones y la información de facturación.",
        steps: [
          "Datos de facturación. Agregá los datos que querés que figuren en el comprobante de tu compra. Ingresá el nombre y apellido del titular y su CUIT o CUIL de 11 dígitos, sin guiones ni espacios.",
          "Elegí la condición frente al IVA. Si seleccionás Consumidor Final, completá los datos del titular. Si seleccionás Responsable Inscripto, agregá también el nombre de la empresa o su razón social. Podés marcar Usar como datos predeterminados en mis compras antes de elegir Guardar Datos.",
          "Dirección de entrega. Agregá la calle y el número, seleccioná la provincia y la localidad o departamento, y escribí el código postal. Si vivís en un edificio o complejo, podés agregar piso, departamento, manzana y entrecalles.",
          "Elegí Abrir Google Maps, buscá la dirección y ubicá el pin en el acceso correcto. Revisá los datos del formulario y agregá indicaciones si ayudan al repartidor, por ejemplo, qué timbre tocar o por qué entrada llegar.",
          "Guardá la dirección. Si es la que usás habitualmente, marcala como predeterminada. Si ya tenés varias direcciones o datos de facturación guardados, revisá cuáles seleccionaste antes de pagar.",
        ],
        required:
          "Facturación: nombre y apellido, CUIT/CUIL y condición frente al IVA. La razón social también es obligatoria para Responsable Inscripto. Dirección de entrega: calle y número. Cuando el formulario se abre para completar una dirección exigida por el pago, también pide provincia, localidad y código postal.",
        cases:
          "La dirección de entrega indica dónde querés recibir el pedido. Los datos de facturación identifican a quién se emite el comprobante. Si comprás para una empresa y recibís el pedido en otro lugar, podés seleccionar los datos fiscales de la empresa y la dirección de entrega que corresponda. Podés completar la verificación de identidad y edad en el navegador de tu teléfono escaneando el QR de la web.",
        screenshot: "Formularios de facturación y dirección de entrega con ubicación en el mapa",
      },
      {
        id: "ayuda",
        title: "Ayuda",
        purpose:
          "Contactá a soporte si necesitás asistencia con tu cuenta o con el uso de Sercio.",
        steps: [
          "Abrí Ayuda desde el panel.",
          "Explicá qué intentabas hacer y, si corresponde, incluí el número de pedido.",
        ],
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas Frecuentes",
        purpose: "Encontrá respuestas sobre el funcionamiento de Sercio.",
        steps: [
          "Buscá el tema que necesitás y abrí la pregunta.",
          "Si tu caso sigue sin resolverse, entrá en Ayuda para consultarlo.",
        ],
      },
      {
        id: "reportar-problema",
        title: "Reportar Problema",
        purpose: "Informá un error de la plataforma.",
        steps: [
          "Indicá en qué pantalla ocurrió y qué pasos lo provocaron.",
          "Incluí el mensaje de error y, si el formulario permite adjuntos, una captura que ayude a entenderlo.",
        ],
        cases:
          "Para una devolución o un reclamo de un pedido, usá la acción correspondiente en Compras o Ventas.",
      },
    ],
  },
];
