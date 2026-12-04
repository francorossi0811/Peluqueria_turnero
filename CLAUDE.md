# CLAUDE.md

Este archivo le da contexto a Claude Code al abrir este repo. Leelo siempre antes de proponer un plan o escribir código.

## Qué es este proyecto

Turnero web para "La Peluquería de Ariel Enrique" — peluquería unisex, un solo peluquero (Ariel, sin empleados). Hoy gestiona los turnos por WhatsApp y papel; el objetivo es sacarle esa carga de encima sin reemplazar WhatsApp como canal de contacto.

Es un proyecto de portfolio de un estudiante de Ingeniería en Sistemas (4to año). Prioridad: buenas prácticas por sobre velocidad. Nunca generar código sin antes proponer un plan y que sea validado.

## ⚠️ REGLA: nada que se esté desarrollando toca producción (6/9/2026)

Ariel usa la app **en el negocio, con clientes reales enfrente**. El sábado 5/9/2026 cargó
su primera jornada de verdad: 14 turnos, 11 realizados, $160.000 cobrados. Desde ese día
la agenda dejó de ser un entorno de prueba y pasó a ser el registro de su facturación.

Franco pidió el 6/9/2026 que **todo cambio, en las cuatro capas, viva en una branch
separada de producción**. Es la regla que manda sobre cualquier otra de este documento:

| Capa | Producción | Dónde se trabaja |
|---|---|---|
| **Git / GitHub** | `main` | rama **`desarrollo`** (o una rama por tarea que salga de ella) |
| **Base (Neon)** | `production` — `br-icy-dust-acborrsz`, compute `ep-wispy-mud-acx20c4v` | branch **`desarrollo`** — `br-late-fire-ac345m68`, compute `ep-winter-credit-ac7on5st` |
| **Backend (Render)** | sirve `main` contra `production` | `npm run dev` local contra la branch `desarrollo` |
| **Frontend (Vercel)** | sirve `main` | `npm run dev` local, con `frontend/.env` en `http://localhost:3000/api` |

- ⚠️ **`backend/.env` apunta SIEMPRE a la branch `desarrollo`.** Nunca más a `production`.
  Hasta el 6/9/2026 apuntaba a producción "porque el negocio estaba cerrado", y esa
  excepción ya no existe: no hay forma de distinguir después un turno de prueba de uno de
  verdad, y limpiarlo a mano requiere borrar filas de la agenda de alguien que factura.
- **Para LEER producción se usa la MCP de Neon** (`run_sql` sobre `br-icy-dust-acborrsz`),
  no el backend local: es solo lectura y no puede escribir por accidente.
- **A `main` se mergea solo cuando Franco lo pide**, y mergear **es** desplegar: Vercel y
  Render publican desde ahí solos. No pushear a `main` sin que lo pida explícitamente.
- ⚠️ **Una migración hay que aplicarla en las DOS branches.** `migrate deploy` a secas toca
  solo la del `.env`, o sea `desarrollo`. Producción necesita un paso aparte, con su
  connection string pasada por `DATABASE_URL` — y con el ritual completo: leer el SQL,
  borrar cualquier línea que toque `turnos_no_solapamiento`, aplicar, y confirmar contra
  `pg_constraint` que el `EXCLUDE` sigue en pie. Si se olvida, el código sale desplegado
  buscando una tabla que ahí no existe y revienta con 500.
- ⚠️ **Los previews de Vercel están APAGADOS, y no es una preferencia de estilo.** Un
  preview (los que Vercel crea solo al pushear cualquier rama) se construye con la
  `VITE_API_URL` del proyecto, que apunta a Render, **o sea a la base real**: cualquiera que
  abriera esa URL —o el propio que la usa para probar— le escribía turnos en la agenda a
  Ariel, desde una rama que ni siquiera está desplegada. Se apagan en
  `frontend/vercel.json`:

  ```json
  "git": { "deploymentEnabled": { "main": true, "*": false } }
  ```

  El `*: false` es lo que importa y por eso no dice `"desarrollo": false`: la regla es que
  **toda** rama que no sea `main` no despliega, incluidas las que todavía no existen. `main`
  se nombra aparte porque cuando una rama matchea dos patrones, Vercel despliega si alguno
  da `true` — así producción sigue saliendo. ⚠️ Vercel lee este archivo **de la rama que
  está por construir**, así que el bloque tiene que estar en las dos ramas; si alguien crea
  una rama desde un commit anterior a esto, esa rama sí va a generar preview.

  La alternativa era un segundo servicio free en Render corriendo `desarrollo` contra la
  branch `desarrollo`, para tener staging de verdad. Se evaluó el 6/9/2026 y Franco eligió
  apagar los previews en vez de armarlo. **Se prueba en local.**
- ⚠️ **Las suscripciones push viven en la base a la que apuntaba el backend cuando se tocó
  "Activar".** Cambiar `DATABASE_URL` en Render deja huérfanos todos los dispositivos
  registrados hasta ese momento: el envío sale, pero a una lista vacía o vieja. Ya pasó —
  ver la nota del final de la Etapa 1. Y al revés: una branch de Neon se copia con la tabla
  `push_suscripciones` adentro, así que **probar contra una copia le hace sonar el celular a
  Ariel de verdad**. Si el flujo que se prueba manda push, vaciar esa tabla en la branch.

⚠️ **Las credenciales del `.env` se vencen.** El 13/8/2026 los connection strings guardados
daban `password authentication failed`. No es el formato —se descartó probando variantes de
`sslmode` y `channel_binding`—, es la contraseña. Cuando pase, se saca una nueva con
`get_connection_string` de la MCP de Neon (estuvo bloqueado por permisos un tiempo; desde el
15/8/2026 funciona) o de la consola.

⚠️ **La rama `v3-ajustes-de-ariel` quedó vieja** y este documento pedía trabajar ahí. Ya no:
la v3 está mergeada y desplegada desde el 16/8/2026, y esa rama quedó atrás de `main`. La
rama de trabajo es `desarrollo`.

### Estado real de producción (verificado el 13/8/2026)

⚠️ **Limpieza del 6/9/2026 — la base quedó con un solo día.** Franco pidió borrar todo lo
que era de prueba y dejar únicamente la jornada real de Ariel. Quedaron **14 turnos** (los
del sábado 5/9), **3 fichas de cliente** y **0 bloqueos**; se fueron 51 turnos, 19 fichas y
la única foto subida, que era de una ficha de prueba y se fue en cascada. **No se tocó nada
de configuración**: los 4 servicios con sus precios y fotos, las 10 franjas de
`horario_laboral`, los 32 feriados, las 3 etiquetas, las cuentas y las 5 suscripciones push
siguen igual, y el `EXCLUDE turnos_no_solapamiento` sigue en pie. Hay un snapshot de Neon
previo, `antes-de-limpiar-6sep` (`snap-square-math-ackzum9j`), por si algo hubiera que
recuperar.

⚠️ **De los 10 clientes del sábado, solo 3 tienen ficha.** (Sin nombres a propósito: el
repo es público y son clientes reales de Ariel. Quien los necesite los lee de la base.)
Los otros 7 Ariel los cargó
**sin teléfono**, y sin teléfono no hay ficha: la identidad de un
cliente *es* el número normalizado (HU-25). Sus nombres viven en `turnos.cliente_nombre` y
no se perdieron, pero no aparecen en la sección Clientes. Si se los quiere fichados, hay que
cargarles el teléfono con `PATCH /admin/turnos/:id/telefono`.

⚠️ **Lo de abajo es de agosto y quedó desactualizado por la limpieza** (los conteos de
turnos y de fichas, y el backfill pendiente, que ya no aplica). Lo de configuración sigue
valiendo.


La lista de "cuando se entregue, hacer esto" que vivía acá **ya está casi toda hecha**. Verificado con `run_sql`, no leído:

- ✅ **Las 17 migraciones están aplicadas** (14 hasta el 13/8, más las tres del 14/8: `realizado_no_se_pisa`, `origen_presencial` y `eliminar_servicio_color`). `foto_de_servicio` matcheó bien: los servicios tienen su foto propia. (La fila duplicada de `servicio_corte_mujer` que aparece sin terminar tiene `rolled_back_at`, así que no bloquea un `migrate deploy` futuro.)
- ✅ **El seed corrió.** Hay dos cuentas, las dos con email: `Ariel` (`admin`) y `Franco` (`super_admin`). **En producción no está el problema de las dos cuentas de Ariel** — eso era exclusivo de la base de desarrollo, que ya no existe, así que el punto se puede dar por cerrado.
- ✅ **Los precios están cargados**: Corte clásico $16.000, Corte + Barba $25.000, Barba $10.000, Corte de Pelo mujer $20.000. **Son los cuatro servicios que hay** — "Color" se borró el 14/8/2026 (fila + entrada del `seed.ts`, las dos cosas: el seed busca por nombre y lo habría resucitado).
- ⚠️ **Las duraciones reales no son las del seed.** Ariel las editó desde el panel: Corte clásico 20 min, Corte + Barba 30, Barba 15, Corte de Pelo mujer 30. El seed sigue diciendo 30/45/20 y está bien que así sea — solo crea lo que falta, nunca pisa.
- ✅ **Los feriados se sincronizaron** solos: 32 filas, de 2026-01-01 a 2027-12-25.
- ✅ **Ariel ya está usando la v3 de verdad**: 2 turnos cobrados, 3 suscripciones push, y se creó su propia etiqueta **"suele faltar"** además de recolorear "Nuevo" a verde. Eso confirma en la práctica dos decisiones de diseño: que la etiqueta automática se busque por `clave` y no por nombre, y que el color lo elija él.
- 🚧 **Sigue pendiente el backfill.** Al 21/8/2026 queda **1 turno con teléfono y sin ficha** (`cliente_telefono IS NOT NULL AND cliente_id IS NULL`), de 14 en total; el resto tiene ficha porque `crearTurno` se la creó al reservar. Falta correr `npm run backfill:clientes` una vez. ⚠️ El backfill **no** les pone la etiqueta "Nuevo": son clientes que ya venían.

⚠️ **Ojo con dar por sentado que la peluquería está cerrada.** El 14/8/2026 había turnos `reservado` para ese mismo día (10:00 y 10:40) y uno del día anterior sin cerrar. Franco confirmó que eran de prueba y autorizó aplicar las migraciones, pero la regla no cambia: **antes de correr cualquier cosa que escriba, preguntarle**. Un `SELECT` sobre `turnos` de los próximos días es la forma rápida de ver si hay actividad real.

## Antes de hacer nada

1. Leé **todo** `Docs/historias-de-usuario-casos-de-uso.md` (requisitos, historias de usuario, casos de uso y casos borde ya definidos y validados).
2. Leé **todo** `Docs/arquitectura.md` (capas del sistema y por qué).
3. Si algo de lo que te piden no está contemplado en esos documentos, preguntá antes de asumir — no improvises reglas de negocio nuevas.

## Stack

- **Frontend:** React + Vite, Tailwind CSS. Deploy en Vercel.
- **Backend:** Node + Express, API REST. Deploy en Render.
- **Auth:** JWT, solo para el panel de Ariel (el cliente no tiene cuenta).
- **Base de datos:** PostgreSQL (Neon o Supabase).

## Reglas de negocio clave (resumen — el detalle está en Docs/)

- Un solo peluquero, no hay selección de estilista.
- El cliente reserva sin cuenta; su turno se administra con un **link único no adivinable** (token), no con login.
- Cliente puede cancelar/reprogramar solo hasta **60 minutos antes**.
- ⚠️ **Los horarios candidatos NO son solo la grilla de 20 minutos** (14/8/2026). Son esa grilla (`PASO_MINUTOS`, anclada al inicio de la franja) **más el final de cada turno o bloqueo del día** — `candidatosDeLaFranja` en `disponibilidad.service.ts`. Sin lo segundo la grilla nunca se re-ancla a lo agendado y se pierde el rato entre que un turno termina y llega el próximo múltiplo de 20: una Barba de 15 min a las 17:00 termina 17:15 y el siguiente horario ofrecido era 17:20; un turno de 30 a las 18:00 terminaba 18:30 y el siguiente era 18:40. Se encadena solo (un turno nuevo a las 17:15 de 20 min hace candidato a 17:35) y **vale igual para el cliente y para Ariel**: una sola cuenta de disponibilidad. El candidato pegado al final pasa por el mismo filtro de cierre que los demás, con test propio sobre ese borde. Verificado contra producción: con un Corte + Barba 10:00–10:30 y una Barba 10:40–10:55, el primer horario libre pasó de 11:00 a **10:55**.
- ⚠️ **El cierre no tiene tolerancia**: un horario se ofrece solo si el turno entra **completo** antes de que cierre (`inicio + duración <= cierre`, CU-04). El que termina **exactamente** a la hora de cierre sí entra; el que se pasa un minuto, no. Hasta el 11/8/2026 este documento decía que había "10 minutos de margen" sobre el cierre: **era falso** — nunca existió en el código ni en las HU, y estaba invitando a implementarlo. Hay un test que fija los dos bordes. Lo que sí existe es otra cosa distinta: la **antelación mínima de 30 minutos** para reservar online (`MARGEN_MINIMO_MINUTOS`), que mira "ahora", no el cierre, y que las acciones de Ariel pasan en 0.
- **Ariel puede cargar turnos hasta 7 días para atrás** (HU-08, 14/8/2026): atiende clientes de vidriera y los registra cuando tiene un rato libre. Lo habilita el flag `permitirPasado` de `disponibilidad.service.ts` —**no** un `margenMinutos` negativo, que mezclaría dos conceptos en la misma variable— y solo lo enciende la ruta nueva `GET /api/admin/disponibilidad`, que además va siempre con margen 0. El cliente no cambió: sigue con sus 30 minutos de antelación y nunca ve una hora pasada. ⚠️ El flag **no toca el cierre**; hay un test que fija los dos bordes con el flag encendido. En la UI el pasado se marca en ámbar, con cartel antes de confirmar y el botón cambiado a "Registrar turno pasado".
- ⚠️ **Un turno `realizado` no se puede pisar; uno `ausente` o `cancelado` sí** (14/8/2026). Antes `ocupados` solo miraba `reservado` y, con el pasado habilitado, eso pasó a ser un agujero real. La regla vive en los dos lados: `obtenerDetalleDelDia` y el predicado del `EXCLUDE`, que ahora es `estado IN ('reservado','realizado')`. **`ausente` sigue afuera a propósito** — liberar el rato al marcarlo es el flujo que Ariel usa todos los días. Consecuencia: marcar Realizado puede fallar con 409 `TURNO_SE_SOLAPA_CON_REALIZADO` si ese rato ya se le dio a otro turno que se hizo.
- ⚠️ **El Ausente se puede sacar, a Reservado o a Realizado** (13/9/2026). Las transiciones del `PATCH …/estado` viven en `puedePasarA` (`turnos.service.ts`, con test que fija la tabla entera): `reservado → realizado | ausente` y `ausente → reservado | realizado`. **Nada más**: realizado, cancelado y reprogramado no vuelven atrás. Como marcar Ausente libera el rato, sacarlo puede chocar con el turno que Ariel metió en ese hueco: lo frena el `EXCLUDE` y responde **`409 HORARIO_YA_OCUPADO`**, un código distinto de `TURNO_SE_SOLAPA_CON_REALIZADO` porque el mensaje es otro — ahí no hay que decidir cuál se hizo, hay que avisar que el horario ya tiene dueño. En la pantalla el aviso sale **en la fila o en el detalle del turno**, no arriba de la página.
- **`origen` es `online | presencial | llamada | whatsapp`** (14/8/2026). `presencial` es el cliente de vidriera; `llamada` se llamaba `telefono` y se renombró porque se confundía con `clienteTelefono`, que es un dato de contacto y no un canal. El `RENAME VALUE` de la migración conservó las filas que ya existían.
- ⚠️ **Una persona no puede acaparar la agenda** (HU-28, 15/8/2026): máximo **6 turnos `reservado` en cualquier ventana móvil de 7 días** por ficha de cliente, y **90 días** de horizonte hacia adelante (`DIAS_FUTURO_PUBLICO`). Antes no había **nada**: ni tope de cantidad ni tope hacia el futuro, así que la API aceptaba un turno para 2028. Los dos valen en las **dos** puertas públicas —`crearTurno` y `reprogramarTurno`— y **ninguno alcanza a Ariel**: se apagan con el mismo `esAdmin = Boolean(input.origen)` que ya distinguía los dos llamadores. La ventana es móvil y no lunes-a-domingo a propósito: con la semana del calendario entran 3 turnos de viernes a domingo y 3 más de lunes a martes, seis en cinco días. Solo cuenta `reservado` —cancelado y ausente liberaron el rato, realizado ya pasó—, así que cancelar libera el cupo enseguida. Al reprogramar, el turno no se cuenta contra sí mismo: si no, moverlo dentro de su propia semana fallaría justo cuando no cambia nada. ⚠️ **El tope era 3 y pasó a 6 el 23/8/2026**, junto con la reserva en grupo (HU-31): una familia de tres no es un acaparador, y con 3 no le alcanzaba ni para una pasada. Y eso **afloja el tope también para el que reserva de a uno** — inevitable sin una columna de grupo, que se decidió no crear. ⚠️ **El límite es por teléfono normalizado, así que no frena a quien inventa un número distinto en cada reserva.** Es una decisión consciente y está escrita en HU-28, no un olvido: la alternativa era rate limit por IP (castiga a la familia que reserva desde la misma casa) u OTP (un paso más en *todas* las reservas para frenar algo que todavía no pasó).
- ⚠️ **Un cliente puede reservar un BLOQUE de hasta 6 turnos seguidos** (HU-31, 23/8/2026). El flujo es: elige un servicio → **le pregunta cuántos turnos** (1 a 6) → dice qué se hace cada uno → el sistema le ofrece solo los horarios donde entra el bloque **completo** → carga los datos una vez (un nombre por turno, **un solo teléfono y un solo mail**, así que la ficha es una sola). Va por `POST /api/turnos/grupo`, **endpoint aparte**: reservar un turno solo no pasa por una línea de código nueva, ni en el backend ni en el frontend (`turnos.length === 1` sigue llamando a `crearTurno`), y esa es la garantía de que el caso normal no puede romperse. Los inserts van en el **primer `$transaction` del proyecto**: entran todos o ninguno.
  - ⚠️ **La idea que hace simple todo esto: un bloque pegado ocupa lo mismo que UN turno de la duración total.** Así que "¿dónde entran los tres?" lo responde `calcularHorariosDelDia` con la suma de las duraciones — **no hay un buscador de huecos aparte**, que habría sido reimplementar CU-04 al lado de CU-04. De ahí salen gratis dos cosas que si no habría que programar: el bloque **no puede cruzar el descanso** (cada franja se evalúa por separado) ni pasarse del cierre. Y hereda el re-anclaje a lo agendado: verificado, un bloque de 65 min se ofreció a las **11:05**, que es el final de un turno existente.
  - ⚠️ **El cliente manda UNA sola hora, la del primero; las demás las deriva el backend** (`horariosDelBloque`). Eso **eliminó** una clase entera de errores en vez de validarla: cuando cada turno llevaba su propia hora había que chequear que no se pisaran entre sí y explicarlo con un error propio, porque la disponibilidad no puede verlo (ninguno existe todavía en la base). Con una sola hora, un bloque con huecos o superpuesto **no es representable**. Se fueron `indiceDelSolapamientoInterno`, el 409 `TURNOS_DEL_GRUPO_SE_PISAN` y el filtro `descontarHorariosDelGrupo` del frontend.
  - ⚠️ **Y arregló el empaquetado**, que en la versión anterior era una limitación anotada: los turnos van pegados borde con borde, así que una Barba de 15 a las 10:00 hace arrancar al siguiente 10:15 y no 10:20. Verificado contra la base: 11:05–11:20, 11:20–11:40, 11:40–12:10, sin un minuto de hueco.
  - ⚠️ **`MAX_TURNOS_POR_GRUPO` ES `MAX_TURNOS_POR_SEMANA`**, los dos 6. Quien pide el bloque más grande gasta de una todo su cupo de la semana, y no hay razón para que la pasada corte antes que la ventana; dos números distintos obligaban a explicar dos reglas en la misma pantalla.
  - ⚠️ **Un bloque de 6 puede no entrar en ningún lado**: 6 × 30 = 180 minutos, exactamente lo que dura la franja de la mañana. La pantalla lo dice con esas palabras y ofrece sacar menos, en vez de mostrar una grilla vacía día tras día. 🚧 Esa rama está escrita pero **no se llegó a ver en pantalla**: en la base de prueba siempre había algún día con la franja libre.
  - ⚠️ **`excedeLimiteSemanal` toma una LISTA de fechas nuevas, y ya no suma un `+1` fijo.** Con un bloque de tres el mismo día, aquel `+1` contaba 1 en vez de 3 y el tope no frenaba nada. Ahora las nuevas se cuentan dentro de la ventana, y el bucle se ancla en **cada** una. Hay dos tests que se caen si alguien deshace cualquiera de las dos cosas.
  - **`GET /api/disponibilidad` acepta `servicioIds` (lista) además de `servicioId`.** El singular se queda porque lo usan la reprogramación y el panel, que preguntan por un servicio.
  - ⚠️ **Ariel también carga bloques desde el panel** (3/9/2026), por `POST /api/admin/turnos/grupo`. Es `crearTurnosEnGrupo` con el **mismo** `origen` que ya discriminaba a `crearTurno`, así que hereda sus tres asimetrías de siempre y **ninguna** de las reglas del cliente: sin tope de cantidad, sin tope semanal, sin antelación mínima y con los 7 días hacia atrás de HU-08. Además su nombre no pasa la regla de "solo letras" ("Señora del 3B") y el teléfono es opcional — sin teléfono el bloque queda sin ficha, igual que un turno suelto. Ruta aparte de la pública **porque es la ruta y no un flag del body la que dice quién crea el turno**: si `origen` viniera del cliente, cualquiera se saltearía los dos topes.
  - ⚠️ **Cuando el bloque lo carga Ariel, el nombre es UNO SOLO para los N turnos**
    (4/9/2026). Es la cuarta asimetría panel/cliente de este endpoint, y el motivo es el
    reloj: Ariel lo carga con la persona enfrente, y **el bloque entra entero o no entra**,
    así que cada segundo tipeando es ventana para que un cliente de la web le tome un rato
    del medio y el `POST` falle con 409. Con cuatro nombres eso eran ~40 segundos; con uno,
    ~10. **El flujo público no cambia**: ahí el bloque es una familia anotándose junta, son
    personas distintas y cada una pone la suya. Los nombres por turno siguen aceptándose en
    el body del endpoint manual (si van, ganan) — lo que dejó de pedirlos es la pantalla.
    ⚠️ **No cierra la carrera, la acorta**: el que llega segundo sigue viendo "ese horario
    se acaba de ocupar". Lo que sí estaba mal y no era: el modal **nunca** borró lo tipeado
    en ese caso, así que la colisión no le hacía rehacer nada, solo reelegir la hora.
  - ⚠️ **De ahí sale `PATCH /admin/turnos/:id/nombre`, y los dos van juntos.** Sin poder
    renombrar después, guardar cuatro turnos que dicen lo mismo sería una puerta de una
    sola dirección — no había **ninguna** forma de cambiar el nombre de un turno desde la
    app (los `PATCH` que existían eran fecha/hora, estado, teléfono y cobro). Es el mismo
    patrón que `…/telefono` (HU-25) y `…/cobro` (HU-27): un dato que se puede guardar
    incompleto necesita una puerta para completarlo después. En la pantalla es un botón
    chiquito dentro del detalle del turno, cerrado por defecto. ⚠️ **No toca la ficha del
    cliente**: la identidad es el teléfono normalizado y en la interfaz manda el apodo, así
    que si la ficha tiene apodo el modal avisa que en la agenda va a seguir viéndose ese.
  - ⚠️ **`TECHO_TECNICO_DE_BLOQUE` (20) NO es una regla de negocio** y no hay que leerlo como una. La del cliente es `MAX_TURNOS_POR_GRUPO`; Ariel no tiene ninguna. Ese número solo evita que alguien pida calcular la disponibilidad de un bloque de mil turnos.
  - ⚠️ **Se perdió poder reservar en días distintos en una pasada.** El flujo anterior ("Agregar otro turno") lo permitía; el bloque es por definición un solo día y seguido. Fue una decisión de Franco.
  - El push a Ariel es **uno solo** con tag propio (`turnos-grupo-<id>`); los mails al cliente son **N, secuenciales**, cada uno con su link y su `.ics`. `construirNotificacionTurnosNuevos` y `mensajeDeTurnosConfirmados` **delegan** en la versión de a uno cuando hay uno, con tests de igualdad que lo fijan.
- ⚠️ **Un 401 solo cierra la sesión si corresponde al token que está guardado AHORA** (`debeCerrarSesion` en `api/client.ts`, 3/9/2026). Sin esa guarda, un request que salió con un token viejo y llegó tarde mata la sesión **nueva**, y el síntoma es "me logueo y a los segundos me desloguea": el panel arranca con la sesión vencida y dispara sus requests → `RequireAuth` manda al login → Ariel entra y se guarda un token nuevo → los 401 de aquellos requests llegan **después** y lo borran. El camino de **éxito** ya tenía esta guarda (para que una respuesta vieja no reviva una sesión cerrada) y el de **error** no: se arregló uno sin mirar su espejo. Hay tests que fijan los dos lados.
- ⚠️ **Un `X-Token-Renovado` no se guarda solo porque vino en un header** (`debeGuardarRenovacion` en `api/client.ts`, 4/9/2026). El síntoma era "entro con cualquier cuenta, toco cualquier cosa y me echa", **en una sola computadora** — nunca en incógnito ni en el celular. El rastro, capturado en el navegador: el login guardaba un token válido y 7 segundos después otro `setToken` lo pisaba con un token **de otra cuenta, emitido 16 días antes y vencido hacía 9**; `RequireAuth` leía ese y rebotaba al login. **No hubo ni un 401**: la respuesta era un 200 servido desde la **caché HTTP del navegador**. La cadena, medida contra producción y no deducida: las respuestas del panel viajaban con `ETag` y **sin `Cache-Control`**, así que el navegador las guardaba en disco con el `X-Token-Renovado` adentro —que es una credencial—; sin **`Vary: Authorization`** esa copia no quedaba atada a la sesión; y al revalidar, el `304` no reenvía el header, así que por las reglas de HTTP el navegador **conserva el de la copia vieja** y se lo entrega a la app como si fuera de ahora. La causa raíz se tapó en el backend (`Cache-Control: no-store` en `requireAuth`, antes de cualquier `return` para que cubra también los 401), pero la guarda del cliente se queda igual por dos motivos: las copias ya cacheadas siguen vivas en los navegadores hasta que caduquen, y **un token es lo único que decide quién sos** — no puede depender de que ningún intermediario se porte bien. Son cuatro condiciones y ninguna sobra: el request salió con el token guardado hoy (la guarda vieja, la de `debeCerrarSesion`), el renovado se puede leer y **no está vencido**, es de la **misma cuenta** (`sub` — sin esto una respuesta cacheada te cambia de identidad en silencio), y su **`iat` es estrictamente mayor** — esta última es la que ataja el caso que las otras dejan pasar: un token viejo que todavía no venció, que se ve sano y solo acorta la sesión sin que nada lo delate. ⚠️ De paso el `no-store` tapa un agujero de privacidad que estaba al lado: la agenda cacheada de una cuenta se le podía servir a otra en el mismo navegador, porque la entrada de caché se indexa por URL y no por quién la pidió. Hay 9 tests sobre `debeGuardarRenovacion` y se verificó en el navegador por los dos lados: con el backend mandando el header envenenado en **cada** respuesta el panel navega entero sin perder la sesión, y un token a mitad de vida se sigue renovando.
- ⚠️ **Cuando la sesión vence, el login dice por qué.** Una pantalla de login sin explicación se lee como "la app me echó" — el mismo malentendido que ya había causado la flechita de atrás de Chrome. El aviso viaja por `sessionStorage` (no por la URL: no tiene por qué quedar en el historial) y **se consume al entrar, no al leerlo**: con `StrictMode` React monta, desmonta y vuelve a montar, así que consumirlo en el render o en un `useEffect` de montaje hace que no se vea nunca. Es un bug que no aparece compilando, solo mirando la pantalla.
- ⚠️ **Ariel puede cargar turnos FUERA DE HORARIO** (HU-35, 10/11/2026), con el "+" redondo
  que hay debajo del último horario de cada franja, **solo en la vista Semana**. ⚠️ En la
  vista Día no hay "+" (Franco lo pidió sacar el mismo día): ahí el turno extra se ve recién
  cuando ya se cargó, como cualquier otro. Van por
  `POST /api/admin/turnos/extra` → `crearTurnoExtra`, que **no pasa por la disponibilidad**:
  la valida `entraComoTurnoExtra` contra `huecosExtraDelDia` (después del cierre de una
  franja abierta, hasta que abre la siguiente — 17:00 a la mañana — o hasta las **23:59**
  la última). **Por eso el cliente no los ve**: la disponibilidad pública y `POST /api/turnos`
  no se tocaron. Estirar el horario de ese día habría abierto el rato para todos.
  - **Sin columna nueva ni migración**: un turno extra es un turno normal que cae fuera del
    horario del día. Se marca, se cobra, se reprograma, entra en Cobros y en el Excel.
  - ⚠️ **El tope es 23:59 y no 24:00**: `hora_fin` es `TIME`, un turno que termina a las
    24:00 se guarda como `00:00` y el `EXCLUDE` corta con rango invertido (500).
  - ⚠️ **La grilla semanal se estira para mostrarlos** (`extenderConExtras`): sin eso, un
    turno de 13:20 no caía en ningún tramo y no se dibujaba. Cuando estira, suma un
    renglón de 20 minutos rayado debajo, que es donde vive el "+" de cada día.
  - ⚠️ **Si la franja no tiene extras en la semana, NO se estira** (pedido de Franco el
    mismo 10/11): el renglón rayado vacío era espacio muerto todas las semanas.
  - ⚠️ **Los "+" son de dos clases** (como quedó el 11/11/2026, después de varias vueltas):
    - **Uno en la columna de horas**, en la celda naranja de la **última hora normal** de
      cada franja (12:40, 19:40), **siempre**, en cualquier semana y estire o no la grilla.
      No señala ningún día, así que la ventana **siempre** muestra el selector con los días
      cargables de la semana a la vista, y **sin ninguno marcado**, ni siquiera hoy: Franco
      pidió que no se cargue para hoy de entrada. El formulario aparece recién al elegir.
    - **Uno por día, solo en los días que ya tienen un extra en esa franja**, debajo del
      último, para seguir sumando. Ese abre la ventana directo con su día, sin selector.
      En los días sin extra no hay "+" propio: para empezar está el de la columna.
    - Lo deciden `TramoExtendido.cierre`/`conExtras` y `OpcionExtra[]` (con `fechaInicial`
      en `null` para "que elija"); el botón es `BotonMasExtra` en los dos lugares.
  - ⚠️ **El "+" sigue la cadena desde el cierre, no "después del último"** (`proximaHoraExtra`
    en `utils/turnoExtra.ts`, la copia del frontend que solo dibuja). Con extras a las 13:00
    y a las 16:40, "después del último" daba 17:00 = el tope y el botón desaparecía aunque
    13:20–16:40 estaba libre. Visto en pantalla.
  - Los campos del cliente de la carga manual viven en `CamposClienteManual`, que usan
    `ModalCargarTurno` y `ModalTurnoExtra`: las reglas del teléfono opcional tienen que ser
    una sola.
- ⚠️ **Ariel le puede poner color a un turno, y ese color le gana al del día** (HU-34, 15/9/2026). Vive en `turnos.color` (`#rrggbb` o `null`) y **solo se mira mientras el turno está `reservado`**: ahí gana sobre el corte de "hoy o antes" de la grilla —un turno coloreado **no pasa a blanco al llegar el día**, que es justo lo que se pidió— y al marcarlo Realizado o Ausente vuelven el verde y el rojo del estado. ⚠️ **El color no se borra al marcar**, a propósito: sacarle el Ausente a alguien devuelve el turno a su color. `cambiarColorDelTurno` **rechaza un turno ya marcado** (409 `TURNO_NO_MODIFICABLE`), porque guardar un color que no se ve en ningún lado se parece demasiado a un color que no se guardó. El texto del bloque lo decide `tintaSobre` (luminancia WCAG, corte en 0,179), no el tema: el fondo lo eligió Ariel y puede ser cualquier cosa. ⚠️ **La paleta de colores recientes es una tabla propia (`colores_recientes`), no una consulta sobre `turnos.color`** — corregido el mismo día: deducirla de los turnos hacía que tocar "Sin color" en el único turno con ese color lo borrara **también de la paleta**, o sea que sacarle el color a un turno le borraba el color de la lista. Se anota en cada elección (`upsert` sobre el color en minúscula) y sacarle el color a un turno no la toca. Vive en la base para que sea la misma en el celular y en la tablet.
- ⚠️ **En la grilla semanal el pendiente se parte por CUÁNDO, y el corte es "hoy o antes"** (`clasesDeEstado` en `GrillaSemana.tsx`, 23/8/2026): blanco lo que está **abierto** —hoy, o un día que ya pasó y Ariel nunca cerró—, mostaza lo que **todavía va a pasar**. Hasta esa fecha el corte era `dia === hoy`, y un `reservado` de ayer volvía a mostaza: se veía **igual que uno de la semana que viene**, o sea que la fila que hay que ir a marcar Realizado o Ausente era justo la que quedaba disfrazada de futuro. ⚠️ La comparación es de **strings ISO** (`dia <= hoy`), nunca `new Date(dia)`: `YYYY-MM-DD` se parsea en UTC y en Argentina correría el borde un día. **La vista Día no se tocó** — su `ESTILO_ESTADO` tiene escrito por qué ahí el chip `reservado` es siempre mostaza: la vista ya está parada en un día, así que "es de hoy" no distingue nada. El re-render a medianoche ya estaba cubierto por `useMinutosAhora` + el `hoyIso()` que se llama en el JSX.
- ⚠️ **Las fotos que sube Ariel viven en Postgres** (`imagenes.datos`, HU-29, 16/8/2026), comprimidas **en el navegador** a ~150 KB antes de subir. No fue preferencia: no había ningún lugar donde un archivo subido sobreviviera —`frontend/public` se hornea en el build de Vercel y el disco de Render es efímero— y un bucket traía cuenta nueva y trámite externo, lo mismo que tiene frenado a WhatsApp. **El techo es real**: Neon free son 0,5 GB. ⚠️ **Eran dos los números que lo sostenían y desde el 23/8/2026 queda uno solo**: Franco pidió sacar el tope de **5 fotos por ficha** (Ariel sabe que ocupan y prefiere cuidarlo él antes de que el sistema le corte en la mitad de un trabajo), así que lo único que queda es la compresión a ~150 KB. El techo dejó de ser estructural y pasó a depender de que alguien mire un número — por eso el medidor de "Mi cuenta" **dejó de ser informativo** y ahora muestra el uso contra `PRESUPUESTO_DE_FOTOS` (400 MB, no los 500 de Neon: la misma base guarda turnos y clientes). Mudarse a un bucket después no toca ninguna pantalla, porque el frontend solo ve `/api/imagenes/<id>`.
- ⚠️ **`servicios.foto` (string) y la fila de `imagenes` conviven, y la subida gana.** Las 4 fotos originales son rutas estáticas que sirve el CDN de Vercel y **no se migran** — es mejor que servirlas desde Render. La prioridad se **calcula** en `fotoDeServicio`, nunca se escribe la URL dentro de `servicios.foto`: serían dos escrituras que pueden divergir. Consecuencia para el frontend: `servicio.foto` es una **URL opaca** y hay dos servidores detrás, así que pasa por `urlDeFoto` — un `src` relativo a `/api/imagenes/...` pega contra Vercel y da 404 en producción.
- ⚠️ **Las rutas de fotos se montan ANTES del `express.json()` global** en `app.ts`, con su propio parser de límite más alto. El global tiene el default de 100 KB y tiraría un 413 crudo antes del handler; subirlo haría que toda la API acepte megabytes para que dos endpoints puedan. `express.json` se saltea si el cuerpo ya fue parseado, y de ahí sale el orden.
- ⚠️ **El `mime` de una imagen se acepta de una lista cerrada, y SVG está afuera a propósito**: es un documento que puede traer `<script>` y se serviría desde nuestro propio dominio. `image/*` a secas sería XSS, no una foto fea.
- ⚠️ **Los tres errores de `POST /api/turnos` son 409** (`HORARIO_NO_DISPONIBLE`, `LIMITE_SEMANAL_ALCANZADO`, `FUERA_DE_HORIZONTE`), así que **hay que ramificar por `codigo`, nunca por status**. `ReservarPage` hacía lo segundo y le mostraba "ese horario se acaba de ocupar" —falso— a quien había llegado a su tope, encima rebotándolo al paso del horario y perdiéndole la hora que ya había elegido. Mismo defecto que ya había pasado con el teléfono.
- La disponibilidad SIEMPRE se recalcula y valida en el backend, nunca solo en el frontend. ⚠️ Y las dos puntas se recortan en vez de rechazarse: `GET /api/disponibilidad` clampea `desde` a hoy y `hasta` al horizonte, así la grilla nunca ofrece un día que la creación va a rechazar.
- Doble reserva del mismo horario: se previene con una restricción de unicidad a nivel de base de datos, no solo con lógica de aplicación.
- El turno guarda una copia (nombre + duración) del servicio al momento de reservar — si Ariel cambia la duración de un servicio después, los turnos ya reservados no cambian.
- Nunca se borra un turno físicamente: la aplicación no hace `DELETE` sobre `turnos`, todo cambio es un `UPDATE` de `estado` (+ `updated_at`). Al reprogramar, el turno viejo queda en estado `reprogramado` y el nuevo apunta a él con `turno_origen_id`. **No hay tabla de historial/auditoría** — el rastro es ese, no un log de cambios.
- La sesión del admin dura 7 días y se renueva sola mientras use el panel; cambiar la contraseña invalida los tokens emitidos antes (HU-15, HU-16).
- **Se entra al panel con el email, no con un usuario** (HU-26). `administradores.usuario` es solo el nombre que se muestra. Hay dos roles: `super_admin` (Franco) y `admin` (Ariel); **la única diferencia es administrar cuentas**, todo lo demás lo puede el `admin`.
- ⚠️ **El cliente reserva SIN email** (15/9/2026, pedido de Franco). Era opcional, pero el campo se leía como "hay que mandar algo por mail" y confundía a Ariel y a los clientes. Se sacó **también del backend**: `bodySchema` y `grupoSchema` ya no declaran `clienteEmail` (zod lo descarta si llega, así que un bundle viejo no da 400), y `POST /api/turnos/:id/enviar-confirmacion` —con `guardarEmailDelCliente` y `TurnoYaTieneEmailError`— se borró. **El mail sigue vivo en la carga de Ariel**: `bodyManualSchema` y `grupoManualSchema` lo declaran aparte (`emailOpcionalSchema`), y con email cargado sale la confirmación con link y `.ics` como siempre. La columna `turnos.cliente_email` no se tocó: sin migración.
- El **teléfono se valida en dos niveles**, y desde el 14/8/2026 los dos corren en las **tres** puertas (reserva pública, carga manual y `PATCH …/telefono`): `esTelefonoValido` mira cómo está escrito (7 a 15 dígitos, con espacios/guiones/paréntesis y un `+` inicial) y `esTelefonoUtilizable` mira si el número **puede existir** (`aE164`, metadata `max` de `libphonenumber-js`). **Es obligatorio cuando reserva un cliente por la web** (es el único dato con el que Ariel lo ubica) y **opcional cuando el turno lo carga Ariel a mano**, porque no se sabe los números de memoria; si escribió algo, tiene que pasar las dos reglas. La diferencia se hace sobrescribiendo el campo en `bodyManualSchema`, no aflojando `bodySchema`.
  - ⚠️ **Por qué la segunda regla está en las tres y no solo en el PATCH, que era donde vivía:** un número bien escrito pero inexistente (`2954123456`) entraba en la reserva, `vincularCliente` no lo podía normalizar y el turno quedaba **sin ficha**; cuando Ariel lo quería completar a mano, el PATCH sí lo rechazaba y le decía "inválido" sobre un número que el sistema ya había aceptado. Una regla decidía si entraba y otra distinta si servía, en momentos distintos, y el que se comía el problema era el que ya no podía corregirlo. Hay un test que fija la diferencia entre las dos reglas.
  - ⚠️ **Sin característica se asume 351** (10/11/2026, pedido de Franco): Ariel tipea los números como le salen. Vive en `interpretar` de `utils/telefono.ts`, o sea dentro de `aE164`, así que lo heredan las tres puertas, la ficha y los avisos sin tocar a ninguno. **Solo es una segunda oportunidad**: primero se lee el número tal cual y el 351 se prueba únicamente si así no es válido, con **7 dígitos** (`555 1234`) o **9 que empiecen con `15`** (`15 555 1234`), y nunca con `+` adelante. Por eso el mínimo de `esTelefonoValido` bajó de 8 a 7, en las dos copias. Un `4555 1234` (fijo porteño sin el 11) se sigue rechazando. Lo guardado no cambia: `cliente_telefono` queda como lo tipeó Ariel. Verificado por las tres puertas contra `desarrollo`.
  - ⚠️ La copia del frontend (`utils/validaciones.ts`) tiene **solo la primera**: la segunda necesita la metadata de `libphonenumber-js`, cara para el bundle público. El backend rechaza y las dos pantallas muestran su mensaje **pegado al campo** — en `ReservarPage` eso además implica **quedarse en el paso de datos**, porque antes rebotaba al paso del horario con un mensaje genérico.
- **En un feriado Ariel trabaja medio día por defecto** (la primera franja del día). Puede pasarlo a día completo o a cerrado desde el panel. Vive en `feriados.modalidad` (enum de tres, default `medio_dia`), y solo tiene efecto en los días que trabaja. Los feriados se cargan solos desde Nager.Date, y la sincronización **nunca pisa la modalidad** que eligió Ariel.
- **Un cliente es un teléfono normalizado** (HU-25), no un nombre: dos turnos con el mismo número son la misma persona. La ficha se crea sola dentro de `crearTurno`; un turno sin teléfono no tiene ficha hasta que se lo cargan. El **apodo** que le pone Ariel manda sobre el nombre con el que reservó el cliente, en toda la interfaz.
- **Los días que trabaja Ariel salen de la tabla `horario_laboral`** ("sin filas = cerrado"), nunca de una constante en el código. Hoy da martes a sábado. La vista "Semana" de la agenda va del primer al último día laboral, anclada en domingo — si Ariel abre los lunes desde el panel, la agenda lo sigue sola.
- Los avisos al cliente salen **por WhatsApp** (HU-22), con el mail como **respaldo**: se manda el mail solo si no hay teléfono, si el número no se puede pasar a E.164, o si el envío falla. El teléfono se **guarda como lo escribió la persona** y se normaliza recién al momento de enviar (`utils/telefono.ts`), nunca al entrar. Son **tres** avisos —confirmado, reprogramado y cancelado—, cada uno con su plantilla aprobada por Meta. El de cancelación sale por los **tres** caminos de baja: el link del cliente, el panel de Ariel, y la cancelación en masa al bloquear o editar un rango (CU-03). ⚠️ Ese tercero se enganchó recién el 14/8/2026 — era el único que cancelaba sin avisar, y es donde más importa porque son varios clientes de una. Va secuencial y después de responder, para no comerse un rate limit de Meta.
- El cliente que ya no llega a cancelar online tiene **botón de WhatsApp y de llamar** en su pantalla de gestión (HU-03). El número vive en `frontend/src/utils/contacto.ts`: ⚠️ el `9` de celular va **solo** en el link de `wa.me`, nunca en el `tel:` — marcar `+54 9 …` no llama a ningún lado.
- **El cobro se registra al marcar Realizado** (HU-27), nunca se cobra por el sistema. ⚠️ **`servicios.precio` dejó de ser interno el 14/8/2026** y eso **enmienda a HU-27**, que decía que el cliente no lo veía nunca: ahora sale por `GET /api/servicios` y por `GET /api/turnos/:id`, y se dibuja en la tarjeta del servicio, en los pasos horario/datos/confirmación y en el link de gestión. Lo que sigue sin salir de la API pública es el **cobro** (`medioPago`, `montoCobrado`); el mapeo campo por campo de `getServiciosPublico` se conserva igual de explícito, porque es lo que obliga a decidir dato por dato qué se publica. ⚠️ El precio que ve el cliente es **el de hoy**, no el del día que reservó — al revés que `nombre` y `duracionMinutos`, que son el snapshot. El monto del turno **no es un snapshot de la reserva** —al revés que la duración—: se copia del precio del servicio al momento de cobrar y Ariel lo puede pisar. Se puede marcar Realizado sin cobro y cargarlo después (`PATCH /admin/turnos/:id/cobro`); esos turnos se cuentan aparte en la sección Cobros y **no se suman al total**.
- **Los medios de pago que Ariel puede *elegir* son tres** (`efectivo`, `transferencia`, `mercado_pago`) desde el 21/8/2026: Franco sacó `tarjeta` porque Ariel no cobra con tarjeta y con el cliente enfrente era una opción que solo se tocaba sin querer. ⚠️ **El enum de la base sigue teniendo los cuatro y `tarjeta` se sigue mostrando y sumando**: elegir y mostrar son dos cosas distintas. Sacarla del enum de Postgres sería una migración sobre `turnos` —la tabla del `EXCLUDE` escrito a mano— por un valor que en producción no usa nadie (verificado: 0 turnos). La lista de lo elegible vive en `MEDIOS_COBRABLES` (`frontend/src/utils/dinero.ts`) y la regla se aplica **también en el schema del backend**, no solo en la pantalla. ⚠️ En el Excel, el desglose recorre los fijos **más los que aparezcan en los datos** (`mediosAMostrar`): si recorriera solo los fijos, un cobro viejo con tarjeta seguiría sumando en el total sin tener fila donde mostrarse, y el desglose no cerraría con su propio total.
- ⚠️ **Las fechas y horas que entran por la API se validan en un solo lugar** (`backend/src/utils/esquemasFecha.ts`, 21/8/2026) y **los mensajes los lee Ariel**, no un programador: antes decían "Formato de hora inválido, esperado HH:mm." y "Invalid ISO date" —ese último ni traducido, salía crudo de zod—. Ahora dicen qué campo está mal y qué hacer, con las palabras de la pantalla. ⚠️ Y de paso se arregló un defecto real: la regex vieja era `^\d{2}:\d{2}$`, que solo mira la forma, así que **`25:00` pasaba como válida** y `horaDesdeString` la desbordaba al día siguiente dejando el turno a la `01:00` (y `07:75` → `08:15`). La validación aceptaba una hora y el sistema guardaba otra, en silencio. Solo era alcanzable por API —en la UI la hora sale de `InputHora`, que son dos `<select>`—, pero era real. Hay tests que fijan las dos cosas.
- ⚠️ **La agenda se exporta a Excel, y ese filtro NO es el de la agenda** (HU-30, 16/8/2026). `GET /api/admin/agenda/exportar` se lleva **todos los turnos del período menos los `reprogramado`** —los cancelados **entran**—, mientras que `listarTurnosEnRango`, la consulta de la pantalla, filtra `('reservado','realizado','ausente')` y los deja afuera. Son dos reglas distintas a propósito: la agenda dibuja lo que está en pie, la planilla registra lo que pasó. Por eso la exportación tiene su propia consulta en vez de parametrizar la de la agenda. ⚠️ Y ojo con las semanas: se **agrupan** de domingo a sábado (la convención de `domingoDeLaSemana`, la misma de la vista Semana) pero se **titulan** por su martes y su sábado. Si el corte empezara el martes, un turno de lunes no tendría hoja y desaparecería del archivo sin que nada lo delatara. Los totales salen de `resumirCobros`, la misma función que la sección Cobros, así que el archivo no puede contradecir a la pantalla — verificado cruzando los dos contra producción.
- **Fuera de alcance:** sistema de deudas por ausencias, multi-peluquero, y dentro de los cobros el cobro online / seña. Los avisos a Ariel (push), el mail y el WhatsApp al cliente son reales. **WhatsApp y los precios dejaron de estar fuera de alcance en la v3** — ver abajo.

## Estado actual del proyecto

- ✅ Requisitos, historias de usuario y casos de uso — definidos y validados.
- ✅ Arquitectura de alto nivel — definida y validada.
- ✅ Modelo de datos / ERD — definido y validado.
- ✅ Especificación de la API REST — definida y validada.
- ✅ Wireframes / diseño UI — definidos; la interfaz final sigue el diseño que Franco hizo con la herramienta de diseño de Claude (paleta crema/negro/ámbar). El lado del cliente es siempre claro; el panel tiene además una variante oscura (v3), que son los mismos tokens con otros valores.
- ✅ v1 completa: backend, flujo de reserva del cliente y panel de admin, funcionando.
- ✅ v2 completa (tres etapas):
  - Etapa 1 — sesión deslizante que no vence mientras Ariel use el panel, y cambio de contraseña desde "Mi cuenta" (HU-15, HU-16).
  - Etapa 2 — agenda que se actualiza sola con los turnos nuevos marcados, y aviso al celular por Web Push (HU-17, HU-18).
  - Etapa 3 — mail de confirmación al cliente con su link, y "agregar al calendario" (.ics) (HU-02, HU-19).
- ✅ **v3 mergeada a `main` y desplegada el 16/8/2026.** Etapa 1 (arreglos y cambios chicos). Etapa 2 (WhatsApp): código terminado y **probado de punta a punta contra el número de prueba de Meta el 20/8/2026**, con las cuatro plantillas aprobadas. ⚠️ **En producción los avisos siguen saliendo por mail**: falta Coexistence sobre el número de Ariel, así que Render sigue sin credenciales — y el adaptador de consola no cuenta como enviado justamente para que esto no apagara el mail en silencio. El cambio de la cancelación en dos plantillas (20/8) **no está commiteado ni desplegado**. Etapa 3 entera: feriados + grilla semanal y fichas de clientes. Etapa 4 (cobros). Limpieza de la landing (13/8/2026). Más HU-28 (límite de reservas) y HU-29 (fotos). Ver abajo.
- ✅ **HU-30 (exportar la agenda a Excel) mergeada a `main` y desplegada el 17/8/2026.** Ariel ya tiene el menú "Más opciones" y el botón de exportar.
- ✅ **Arreglo del deslogueo por caché desplegado (4/9/2026).** Ver la regla de
  `debeGuardarRenovacion` en "Reglas de negocio clave": `Cache-Control: no-store` en
  `requireAuth` + la guarda del cliente. Sin migraciones, así que no hubo ritual contra
  producción.
- ⚠️ **El canal de avisos de ESTA versión es el link `wa.me`, no la Cloud API** (decidido
  por Franco el 4/9/2026). El cliente manda el mensaje desde su propio WhatsApp con el
  texto ya escrito — ver la sección "WhatsApp por link `wa.me`". La Cloud API queda
  **pendiente y sin bloquear nada**: el código está terminado y probado contra el número de
  prueba de Meta, pero faltan los trámites (Coexistence sobre el número de Ariel, la WABA
  asignada al usuario del sistema, las plantillas recreadas ahí y la información de pago).
  Render sigue sin `WHATSAPP_TOKEN` a propósito.
- ⚠️ **Brevo está configurado pero los mails NO se estaban entregando** (detectado el 21/8/2026). `BREVO_API_KEY` está cargada en `backend/.env` **y en Render** —verificado con `GET /api/auth/recuperacion-disponible`, que devuelve `{"disponible":true}` en producción—, pero `MAIL_FROM` apunta a una casilla que **no estaba dada de alta como remitente** en Brevo, y Brevo rechaza el envío. El remitente ya quedó creado; falta que Franco haga clic en el mail de verificación que le llegó a esa casilla. ⚠️ **Al 4/9/2026 sigue sin hacerse** — Franco lo iba a verificar ese día. Mientras tanto el mail de confirmación al cliente **no llega**, y como el canal de esta versión es el link `wa.me` (que lo manda el cliente desde su teléfono), el mail hoy no es el camino principal sino el respaldo del respaldo.
  - ⚠️ **La trampa que hizo que esto pasara doce días sin que nadie se enterara: Brevo devuelve `201` y recién después rechaza el envío.** O sea que `res.ok` en `brevo.mailer.ts` da `true` y el mailer nunca tira error; y aunque lo tirara, `enviarAvisoPorMail` solo hace `console.error`. La reserva se completa, la pantalla dice que salió todo bien, y el mail no existió nunca. Es exactamente la advertencia de "200 ≠ entregado" que ya estaba escrita para WhatsApp, pasando ahora con el mail.
  - **Cómo diagnosticarlo sin adivinar:** `GET https://api.brevo.com/v3/smtp/statistics/events` (con la api-key en el header) devuelve el motivo real del rechazo por mensaje. Ahí se leyó, textual: *"Sending has been rejected because the sender you used … is not valid."* `GET /v3/senders` lista qué remitentes están validados (`active: true`).
  - Los mails del 7 al 9 de agosto **sí** se entregaron, y salían desde el subdominio que regala Brevo (`…@<id>.brevosend.com`), que viene validado. En algún momento se cambió `MAIL_FROM` y ahí se cortó.

## v3 — lo que pidió Ariel

Se decidió arrancar por los arreglos chicos (todo local, sin depender de trámites externos) y dejar WhatsApp para después.

El plan original está en `~/.claude/plans/tingly-meandering-mitten.md`, pero **quedó viejo**: describe como pendiente todo lo que ya está hecho. Para saber en qué estado están las cosas, vale esta sección, no ese archivo.

### Etapa 1 — arreglos y cambios chicos ✅ terminada y desplegada

Todo hecho y verificado en el navegador:

- **Panel en modo oscuro**, con interruptor en "Mi cuenta" (Ariel usa lentes). Se resuelve redefiniendo las variables CSS bajo `:root[data-tema='oscuro']`; los componentes no saben que existe. El atributo lo pone `useTemaAdmin` en `<html>` — **no** en `AdminLayout`, porque `/admin/login` cuelga fuera del layout, la regla de `body` es global, y `color-scheme` solo sirve en la raíz. El lado del cliente queda siempre en crema.
- **Agenda de martes a sábado**, derivada de `horario_laboral`.
- **Horas siempre en 24 h** (`components/ui/InputHora.tsx`). `<input type="time">` no se puede forzar: usa el idioma del navegador, no el `lang` del documento. Por eso son dos `<select>`.
- **Teléfono opcional en la carga manual**, más "Elegir de mis contactos" (Contact Picker API — existe **solo en Chrome sobre Android**, por eso va detrás de un feature check y no se renderiza en otros lados).
- **Arreglos del push** (HU-18): `pushsubscriptionchange` + `POST /api/push/renovar` (sin auth a propósito — el service worker no tiene el JWT y el evento corre con el panel cerrado; la autorización es conocer el endpoint viejo), `skipWaiting()` + `clients.claim()`, `badge` monocromo, `requireInteraction`, `tag` por turno, `TTL`/`urgency`, y baja de la suscripción vieja antes de suscribir.
- **Push observable**: `enviarATodos` devuelve resultado por dispositivo en vez de un contador, loguea status y host, y lo persiste en columnas nuevas de `push_suscripciones`. Bloque de diagnóstico en "Mi cuenta" con prueba **local** (`showNotification()` directo, sin red) que separa "falla el canal del sistema" de "falla la entrega".
- **Contador en la pestaña** (HU-20), punto en el favicon y `setAppBadge`.
- **Documentación**: HU-20 y HU-21 nuevas, enmiendas a HU-01/07/08/18, tabla `push_suscripciones` en modelo-datos (faltaba desde la v2), API y wireframes.

**Sobre el bug de las notificaciones de Ariel: quedó diagnosticado.** Franco probó en un Android con Chrome y llegan. Eso descarta el backend, las claves VAPID y el cifrado del payload: el problema es Samsung Internet en el celular de Ariel. **Instalarle Chrome es la solución** — y de paso le habilita el selector de contactos. Los arreglos de arriba se hicieron igual porque eran defectos reales.

**Y hay un segundo caso, distinto, que también quedó explicado.** A Franco no le llegaban avisos a su iPhone aunque a su amigo sí. No era iOS: **una suscripción push pertenece a la base de datos que estaba activa cuando se registró**. Su iPhone se suscribió mientras Render apuntaba a desarrollo; cuando volvió a producción, ese dispositivo dejó de estar en la lista que lee el envío. Se arregla desactivando y volviendo a activar los avisos desde la app deployada.

De ahí salen dos cosas que conviene tener presentes:

- ⚠️ **Defecto conocido, sin arreglar:** el panel dice "avisos activados" mirando **solo el navegador** (`suscripcionActual()` en `lib/push.ts`), nunca al backend. Los dos estados pueden estar desincronizados y la pantalla no lo delata. El endpoint `GET /api/admin/push/dispositivos` ya devuelve lo que hace falta para reconciliarlo; falta usarlo en la UI.
- Un **403** al enviar significa claves VAPID que no coinciden con las que firmaron esa suscripción — típico después de rotarlas. Esa fila no se borra sola (a diferencia de 404/410) y el dispositivo tiene que volver a activarse a mano.

Una cosa para no olvidar:

- ~~`hacer_telefono_opcional` y `diagnostico_push` están aplicadas solo en desarrollo~~ — **las dos están aplicadas en producción** desde antes del 13/8/2026, junto con el resto. Ver "Estado real de producción" arriba.
- ⚠️ `diagnostico_push` lleva `DEFAULT CURRENT_TIMESTAMP` escrito a mano en el `updated_at`: Prisma lo genera sin default y la migración falla sobre una tabla con filas. Es exactamente el motivo del ritual de leer el SQL antes de aplicar.

### Etapa 2 — WhatsApp como canal principal ✅ código terminado (HU-22)

Los avisos del turno, con el link de gestión adentro, salen por WhatsApp; el mail quedó como respaldo. Todo verificado en local con el adaptador de consola.

**Cómo quedó armado:**

- `backend/src/services/whatsapp/` — adaptador con el **mismo molde que `services/mail/`**: interfaz, Cloud API por `fetch` nativo (cero dependencias HTTP) y consola. Se elige por la presencia de `WHATSAPP_TOKEN`.
- `backend/src/utils/telefono.ts` — `aE164()`, la traducción de salida. **No toca `validaciones.ts`**: el número se sigue guardando como lo escribió la persona, porque Ariel lo lee para llamar.
- `notificaciones.service.ts` — intenta WhatsApp y cae al mail.
- ⚠️ **El adaptador de consola no cuenta como enviado** (`whatsappEstaConfigurado()` al final de `intentarAvisoPorWhatsapp`). Sin ese detalle, desplegar esto antes de terminar los trámites con Meta apagaría el mail en silencio, que hoy es el único canal que funciona.

**Son tres mensajes, no uno** (confirmado, reprogramado, cancelado). Los textos para presentar a Meta están en **`Docs/plantillas-whatsapp.md`**, que es la fuente de verdad de lo que dicen: el cuerpo no vive en el código, vive aprobado del lado de Meta.

- El tipo de aviso es `TipoAviso` (`'confirmado' | 'reprogramado' | 'cancelado'`) y **no** el `esReprogramacion: boolean` de antes: el booleano se quedó corto apenas apareció el tercer caso.
- ⚠️ **Las tres plantillas comparten las mismas tres variables a propósito** ({{1}} nombre, {{2}} servicio, {{3}} cuándo), así el armador sirve para las tres sin ramificar. Si al cargarlas en Meta se desordenan, el mensaje sale mezclado y **nada del lado nuestro lo delata** — hay un test que fija el orden por eso.
- ⚠️ **La de cancelación no lleva variable de botón**: su botón es una URL estática al inicio del sitio, porque un turno cancelado ya no se gestiona. Mandarle una variable a una plantilla que no la declara es un 400 de Meta.
- **La cancelación avisa a los dos lados**: al cliente el mensaje (por los dos caminos de baja — el suyo y el de Ariel desde el panel; el segundo es el que importa, es la única forma de que se entere) y a Ariel un push con **tag propio**, que si fuera el mismo del alta reemplazaría en pantalla al aviso de la reserva.
- El mail de cancelación **no lleva el .ics adjunto**: un `METHOD:REQUEST` volvería a crear el evento que el cliente quiere sacarse de encima. Borrarlo de su calendario necesita un `METHOD:CANCEL`, que quedó fuera de alcance.

**Las dos trampas que se encontraron probando, no razonando:**

- ⚠️ **`libphonenumber-js` sola NO alcanza.** Solo agrega el `9` de celular cuando encuentra el `15`: `0351 15 459 3325` → `+5493514593325` ✅, pero **`351 459 3325` → `+543514593325`** (fijo) ❌ — y ese es justo el formato del placeholder de nuestro formulario. Hay que agregar el `9` a mano. Si sale sin él, WhatsApp acepta el número y el mensaje no llega nunca.
- ⚠️ Se importa la metadata **`max`** y no la `min` (la del import por defecto): `min` solo mira la longitud y da por válido cualquier argentino de 10 dígitos aunque la característica no exista.
- Se asume **celular** ante un argentino de 10 dígitos sin `0` ni `15`. Es ambiguo de verdad, pero un fijo no tiene WhatsApp: agregarle el `9` es lo único que le da chance de llegar.

**Lo investigado, para no volver a averiguarlo:**

- **Coexistence** (Meta, mayo 2026, ya en todos los países) permite el **mismo número** en la app de WhatsApp Business **y** en la Cloud API a la vez, sin perder chats. Era el bloqueante histórico.
- **No hay abono de plataforma**; se paga por mensaje. Las plantillas *utility* son **gratis dentro de la ventana de 24 h** que abre el cliente al escribir primero.
- **No hace falta verificar el negocio con Meta**: sin verificar el tope son 250 conversaciones **por día**, y Ariel atiende ~230 clientes **por mes**. La **plantilla** es otro trámite distinto y ese sí hace falta — es el formato aprobado para poder escribirle primero a alguien.
- El link entra como **botón de URL dinámica** con una variable al final: `https://…/turno/{{1}}`. Solo viaja el id del turno; la base es parte de la plantilla.

### Conexión con Meta (20/8/2026) — probado con el número de prueba

**Las plantillas son CUATRO y están aprobadas**: `turno_confirmado_v2`, `turno_reprogramado`,
`turno_cancelado_cliente` y `turno_cancelado_negocio`. El detalle completo —los textos, por qué
la cancelación se partió en dos, y las trampas que aparecieron conectando— vive en
`Docs/plantillas-whatsapp.md`, que es la fuente de verdad.

- ⚠️ **`turno_confirmado_v2` no es un typo.** Para cambiarle una palabra se borró y se recreó, y
  Meta bloquea reusar el nombre de una plantilla borrada. **Una plantilla se EDITA con un `POST`
  sobre su id, no se borra.** El default de `plantillaConfirmado` en `env.ts` ya dice `_v2`.
- ⚠️ **La cancelación son dos plantillas y `TipoAviso` tiene cuatro casos**: al que canceló con
  tiempo se le agradece, al que se quedó sin turno porque Ariel no puede atender se le pide
  disculpas. `enviarAvisoDeCancelacion` **exige** `'cliente' | 'negocio'` sin default: un default
  silencioso haría que un llamador nuevo mandara el mensaje equivocado sin que nada lo delate.
  El panel manda **siempre** `'negocio'`, incluso cuando el cliente avisó por teléfono — el
  agradecimiento ya se lo dio Ariel en esa llamada.
- ⚠️ **El tono es en singular**: Ariel es uno solo ("escribime", "tuve que cancelar").
- ⚠️ **Se vio un mensaje aceptado por Meta que no se entregó.** El backend no tenía nada para
  loguear. Es la advertencia de "200 ≠ entregado" pasando de verdad, y **el respaldo por mail no
  la cubre** porque para el código el envío fue exitoso.
- ⚠️ **La lista de destinatarios del número de prueba no acepta la forma con `9`**, así que el
  flujo se probó con `aE164` parcheado en local (revertido). Y apareció evidencia de que **Meta
  normaliza el `9` sola** —manda a `54…` y responde `wa_id: 549…`, y los mensajes llegaron—, lo
  que contradice la nota de la Etapa 2. **Volver a medirlo con el número real antes de darlo por
  sabido.**

**Pendiente, y no es código:**

1. Asignar la WABA `La Peluqueria` al **usuario del sistema** (Business Settings → Usuarios del
   sistema → Agregar activos). Hoy el token permanente ni la ve.
2. **Coexistence** sobre el número de Ariel: figura como `ON_PREMISE` y desde ahí la Cloud API no
   envía ni deja crear plantillas.
3. **Recrear las cuatro plantillas en esa WABA** — son por WABA, las de la de prueba no le sirven.
4. **Información de pago** en Meta: sin eso no salen los mensajes iniciados por el negocio.
5. `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` en Render (van juntas).
6. Verificar que los **mensajes automáticos de la app de WhatsApp Business** (el de bienvenida con
   el link al turnero) sigan funcionando con Coexistence activado. Debería, pero no está probado.

**Fuera de alcance dentro de WhatsApp:** el recordatorio previo al turno, y la respuesta automática al cliente que escribe primero (⚠️ esta última **no necesita código nuestro**: la da la app de WhatsApp Business con su mensaje de bienvenida, y solo hay que pegarle el link del turnero).

### Sincronización de Coexistence (1/9/2026) — el endpoint de un solo disparo

`POST /api/admin/coexistence/sincronizar` ejecuta las dos llamadas de `smb_app_data` que
Meta pide después del Embedded Signup. El detalle está en `Docs/especificacion-api.md` y la
tabla en `Docs/modelo-datos.md`; acá va lo que hay que saber antes de tocarlo.

- ⚠️ **Cada llamada se puede hacer UNA sola vez en la vida del número, y hay 24 horas de
  plazo.** Repetirla o que falle obliga a desvincular el número y rehacer el Embedded
  Signup entero. Por eso **no corre sola en ningún lado**: la dispara una persona y mira el
  resultado. Un job con reintentos o un doble click se llevarían puesta la oportunidad.
- ⚠️ **La garantía de "una sola vez" es el `@unique` de `sync_type`, no un `if`.** Dos
  requests simultáneos pasarían un chequeo en aplicación los dos. Mismo criterio que el
  `EXCLUDE` de `turnos`.
- ⚠️ **La fila se inserta ANTES de llamar a Meta.** Al revés, una caída entre la llamada y
  el registro la dejaría hecha y sin rastro, y el próximo intento la repetiría — el único
  desenlace sin arreglo. Consecuencia asumida: **una llamada fallida bloquea el reintento**,
  y destrabarla es borrar la fila a mano. El 409 lo explica nombrando la tabla y el `DELETE`.
- Es **`super_admin`**: no es operación diaria de la peluquería. ⚠️ Y va con `requireAuth`
  **antes** — `requireSuperAdmin` solo lee `req.admin.rol`, que lo pone aquel; solo, la ruta
  responde 403 siempre.

⚠️ **Conviven DOS versiones de la Graph API a propósito.** Los envíos de mensajes siguen en
`WHATSAPP_API_VERSION` (v23) y la sincronización usa `WHATSAPP_COEXISTENCE_API_VERSION`
(v26), que es la que `smb_app_data` necesita. Subir la global en la misma tarea que una
operación irreversible mezclaría dos riesgos: si algo sale mal, no habría forma de saber
cuál de los dos cambios lo causó. **El upgrade de todos los envíos a v26 es tarea aparte.**

⚠️ **Los eventos `history` del webhook se loguean resumidos** (`phase`, `chunk_order`,
`progress`) y no enteros: durante una sincronización llegan **cientos de chunks** y el log
queda inservible justo el día que hay que mirarlo. Efecto lateral bueno y verificado: cada
chunk trae conversaciones reales de clientes, y el resumen **no las deja pasar al log**.

### Ajustes de Ariel (23/8/2026) — el amarillo, las fotos y los turnos en grupo ✅

Tres pedidos del uso real. Los dos primeros son chicos; el tercero es HU-31.

1. **El amarillo que no se apagaba.** Ver la regla en "Reglas de negocio clave". Una línea
   (`dia === hoy` → `dia <= hoy`), pero el defecto era diario: el pendiente que Ariel tiene que
   ir a cerrar era el único que se veía como futuro.
2. **Sin tope de 5 fotos por ficha**, y el medidor de "Mi cuenta" mostrando el uso **contra
   400 MB**. Ver la regla de las fotos: el techo dejó de ser estructural.
3. **HU-31 — un bloque de hasta 6 turnos seguidos.** Ver la regla en "Reglas de negocio clave".

**Verificado de verdad, no compilado**, sobre la branch descartable `prueba-ajustes-23ago`:

- **La regresión primero**: reservar **un** turno de punta a punta y comparar la URL de WhatsApp
  contra la de antes. Sale idéntica (420 caracteres, el 👇 entero), y el paso de datos con un
  turno se dibuja exactamente igual — label "Nombre y apellido", resumen de una línea, sin ✕ ni
  total.
- El bloque de 3 con **duraciones distintas** (Barba 15 + Corte 20 + Corte + Barba 30 = 65 min):
  `201`, tres ids distintos, **una sola ficha**, y en la base `11:05–11:20`, `11:20–11:40`,
  `11:40–12:10` — pegados, **sin un minuto de hueco**. Es el caso que la versión anterior no
  conseguía.
- La disponibilidad del bloque, medida: 60 minutos corta la mañana en **12:00** (no cruza el
  descanso) y la tarde en **19:00** (no se pasa del cierre), contra 12:40 y 19:40 de un turno
  suelto. Y el bloque de 65 min se ofreció a las **11:05**, el final de un turno agendado.
- ⚠️ **El riesgo número uno quedó descartado midiendo, no razonando**: el SQLSTATE `23P01`
  **sí** sobrevive dentro de un `$transaction` de array, en la misma ruta que ya leía
  `esViolacionDeSolapamiento`. Y la transacción es atómica de verdad: 38 turnos antes y 38
  después de forzar el choque.
- Bordes por API: bloque de 7 → `400` diciendo 6; bloque de 6 → `201` y **gasta todo el cupo
  semanal** (el séptimo turno de esa semana da `409 LIMITE_SEMANAL_ALCANZADO`); el bloque que
  choca contra un turno existente → `409` sin crear nada; a 91 días → `409 FUERA_DE_HORIZONTE`.
- **La regresión de un turno solo, en pantalla**: título = el nombre del servicio, sin el
  cartel de "buscamos un hueco", label "Nombre y apellido", sin total ni ✕, copy en singular, y
  la URL de WhatsApp de 426 caracteres con el mismo texto de siempre.
- `history.length` **no se mueve** al entrar al paso "¿cuántos turnos?". Cero errores de consola
  propios. 375 px sin scroll horizontal, con los 6 selectores de servicio.
- ⚠️ Un defecto encontrado **usándolo y no compilando**: tocar el número saltaba derecho al
  horario, así que los selectores de servicio por turno nunca llegaban a verse y la mamá con dos
  varones y una nena no tenía dónde pedir el corte de mujer. Elegir la cantidad ahora **no**
  cambia de paso.
- 8 fotos seguidas a una ficha dan `201` (antes la 5ª daba `409`), el listado vuelve sin
  `maximo`, y una foto de 700 KB **sigue** dando `400`.

⚠️ **Se agregó `vitest` al frontend**, que hasta ahora no tenía tests. Es dev-only y no entra al
bundle; `npm audit` no sumó ningún aviso nuevo (sigue solo el `nanoid` de siempre). Cubre
`mensajeDeTurnosConfirmados`, con el test de igualdad que protege el caso de un turno solo.

⚠️ **`tsc --noEmit` a secas NO chequea este frontend** (hay project references): pasaba en verde
con dos errores reales adentro. Hay que correr **`tsc -b --force`**.

### ⚠️ Las branches de Neon y a cuál apunta cada cosa (6/9/2026)

| | |
|---|---|
| `DATABASE_URL` de `backend/.env` | branch **`desarrollo`** — `br-late-fire-ac345m68`, compute `ep-winter-credit-ac7on5st` |
| Lo que sirve Render | branch **`production`** — `br-icy-dust-acborrsz`, default, compute `ep-wispy-mud-acx20c4v` |

`desarrollo` se creó el 6/9/2026 **después** de limpiar producción, así que arranca con la
misma foto: los 14 turnos del sábado real y la configuración entera. Ver la regla de arriba
de todo — el `.env` no vuelve a apuntar a `production` nunca más.

⚠️ **A `desarrollo` se le vació `push_suscripciones` a propósito.** Una branch de Neon se
copia con esa tabla adentro, así que un flujo que manda push desde local **le hace sonar el
celular a Ariel de verdad** — ya pasó el 21/8/2026 probando los links de WhatsApp
(`web.push.apple.com → 201` a dispositivos reales). Vacía, el envío sale a una lista vacía y
no molesta a nadie. Si hay que probar el push de punta a punta, se activa un dispositivo
propio desde "Mi cuenta" con el backend apuntando acá. En `production` las 5 suscripciones
siguen intactas.

⚠️ **Esto reemplaza a la receta anterior**, que era crear una branch descartable por cada
prueba y "volver a producción al terminar". Funcionaba, pero dependía de acordarse de dos
pasos y de que el del medio no fallara; y entre el 23/8 y el 4/9/2026 el `.env` estuvo
apuntando a producción con el negocio ya abierto. Una branch fija de desarrollo no depende
de que nadie se acuerde de nada. Las descartables siguen sirviendo para lo que de verdad
son —probar algo destructivo sin ensuciar `desarrollo`—, pero ya no son el mecanismo por
defecto.

**Hay un snapshot de la base previa a la limpieza**: `antes-de-limpiar-6sep`
(`snap-square-math-ackzum9j`), tomado el 6/9/2026 sobre `production`. Es de donde salen los
51 turnos y las 19 fichas de prueba que se borraron, si alguna vez hicieran falta.

**Toda migración futura necesita un paso explícito contra `production`**, porque
`migrate deploy` a secas la aplica solo a la branch del `.env` —que ahora es `desarrollo`—.
Si se olvida, el código sale desplegado buscando una tabla que ahí no existe y revienta con
500. La forma que funcionó: sacar la connection string de production con la MCP de Neon y
pasarla por `DATABASE_URL` en el `migrate diff` y en el `migrate deploy`, y después
confirmar contra `pg_constraint` que `turnos_no_solapamiento` sigue en pie.

⚠️ **Pero esa connection string viene con `-pooler`, y migrar por el pooler deja el candado
de migraciones colgado.** Pasó el 15/9/2026 y costó dos deploys fallidos. `prisma migrate
deploy` toma un `pg_advisory_lock(72707369)` que es **de sesión**; a través de pgbouncer la
sesión del servidor sobrevive a la desconexión del cliente, así que el candado quedó tomado
por un backend del pool después de que la migración terminara bien. El build de Render
—que corre `npm run migrate:deploy` como parte de su build command— esperó sus 10 segundos,
no lo consiguió y cortó con **`Error: P1002 — Timed out trying to acquire a postgres advisory
lock`**. Dos veces seguidas, hasta que el pool recicló esa conexión.

- **Para migrar a mano, usar la connection string SIN `-pooler`** (la directa), que es para lo
  que existe. El pooler es para la aplicación.
- ⚠️ **El síntoma engaña y hay que saber leerlo**: las migraciones quedan aplicadas (las
  aplicó la corrida manual) y la API sigue respondiendo, porque Render deja vivo el deploy
  anterior. O sea que desde afuera parece que salió todo bien y lo que hay es el **frontend
  nuevo contra el backend viejo**. Se detecta pidiendo una ruta nueva sin token: si responde
  `404` en vez de `401`, está corriendo el código viejo.
- **Cómo destrabarlo:** `SELECT pid, application_name FROM pg_locks l JOIN pg_stat_activity a
  USING (pid) WHERE l.locktype='advisory' AND l.objid=72707369`. Si sigue tomado por un
  backend del pool, se espera a que se recicle o se termina esa sesión; después, volver a
  desplegar el mismo commit (`trigger_deploy`), sin tocar código.
- La alternativa que evita todo esto: **no migrar a mano y dejar que lo haga el build de
  Render**, que ya lo hace solo. El paso manual sigue teniendo sentido cuando se quiere ver
  el SQL aplicarse antes de que el código salga.

⚠️ **Enmienda (22/8/2026): el webhook ya no está enteramente fuera de alcance.** Existe `GET`/`POST /api/webhooks/whatsapp` porque Meta lo exige para dar de alta la suscripción — ver `Docs/especificacion-api.md`. **Pero solo cumple el contrato mínimo**: el `GET` hace el handshake y el `POST` responde 200 y loguea. Lo que sigue sin estar es **procesar los eventos**: validar `X-Hub-Signature-256` y leer los `statuses`. O sea que la advertencia de abajo sigue valiendo igual.

⚠️ Sin procesar los estados, **el respaldo por mail cubre el envío que falla, no el que rebota**: Meta responde cuando acepta el mensaje, no cuando lo entrega. **Esto se vio pasar de verdad el 20/8/2026** — un aviso de cancelación que Meta aceptó y nunca llegó, sin nada que loguear.

### Etapa 3 — feriados y agenda en grilla ✅ código terminado (HU-23, HU-24)

Franco pasó la foto de la planilla de Drive: **una hoja por semana** (pestañas "Semana 1…5"), columna de hora + columna de nombre por cada día de martes a sábado, filas cada **20 minutos** — el mismo `PASO_MINUTOS` que ya usaba el backend.

**Feriados (HU-24).** La tabla, el endpoint y la pantalla ya existían desde la v1; faltaba la fuente. Ahora se sincronizan solos desde **Nager.Date**.

- ⚠️ **Regla de negocio nueva, no estaba en ningún documento:** en un feriado Ariel trabaja **medio día por defecto**, y puede pasarlo a día completo o a cerrado. Por eso `feriados.bloquea` (booleano) pasó a `modalidad` (enum de tres). El default es `medio_dia`, no `cerrado`.
- "Medio día" se implementa como **la primera franja de `horario_laboral`**, no como "la mañana": si Ariel cambia horarios, la regla lo sigue sola.
- Lo de "solo los días que trabaja" **no necesitó código**: el `if (franjasDb.length === 0) return 'cerrado'` de `obtenerDetalleDelDia` ya corre antes que el chequeo del feriado. Hay un test que lo fija.
- ⚠️ **El upsert nunca toca `modalidad`.** Es la única columna que refleja una decisión de Ariel; reescribir la fila entera se la borraría en silencio.
- Sincroniza al arrancar solo **el año que no tenga filas** (Render duerme y levanta muchas veces por día), más un botón "Actualizar feriados" en el panel para el feriado decretado a mitad de año.
- La pantalla **esconde los feriados que caen en días que no trabaja**: son 6 de 16, y decidir sobre ellos es decidir sobre nada.

**Grilla semanal (HU-23).** La vista "Semana" pasó de lista a grilla; la vista "Día" no se tocó.

- ⚠️ **El eje vertical es tiempo continuo, no filas.** El alto sale de la duración, así que un turno de 35 min mide 35 minutos y la grilla ya sirve para cualquier duración futura sin tocar el componente. Las líneas de 20 min son fondo de lectura.
- El alto usa la **duración del snapshot**, no la del servicio actual — verificado midiendo el DOM. Es la regla de "el turno guarda una copia" funcionando.
- Dos defectos encontrados **mirando la pantalla, no compilando**: las celdas fuera del horario de *ese* día se veían como huecos libres (el sábado abre 09:00 y cierra 20:30, el resto no), y los huecos de días pasados abrían un modal donde no se podía elegir nada. Los dos arreglados.
- Tocar un hueco abre `ModalCargarTurno` con día y hora puestos. La hora entra como **preferencia**, no como valor fijo: la disponibilidad depende de la duración del servicio, que se elige después.
- ⚠️ **Los turnos que comparten un rato se reparten el ancho en columnas** (`repartirEnColumnas`), como cualquier calendario. Antes se apilaban en absoluto y el de abajo desaparecía por completo. **Que dos turnos se pisen NO es un error de datos y no hay que "arreglarlo" en el backend:** marcar Ausente libera el rato que queda —el cliente no vino a los 10 minutos, Ariel lo marca y mete a otro— y el `EXCLUDE` de la base es exactamente esa regla escrita donde corresponde. La primera lectura de este bug fue endurecer el `EXCLUDE` a los tres estados que la agenda dibuja, y **habría roto justo el flujo que Ariel usa**. ⚠️ **Matiz del 14/8/2026:** el predicado sí se amplió, pero a `('reservado','realizado')` y **no** a los tres — `ausente` sigue afuera, que era el punto. Ver la regla en "Reglas de negocio clave". Los turnos que no se pisan entre sí comparten columna, así el grupo no se angosta de más, y uno solo devuelve `columnas: 1` con los mismos 2 px de cada lado que daba `left-0.5 right-0.5`: **sin solapamiento la grilla queda idéntica a como estaba**. Medido en el DOM sobre columna de 235 px: turno solo 2/230, pisados 2/113 y 119/113.

**Estado de avisos (el defecto que estaba anotado como conocido).** `CuentaPage` cruzaba solo lo que sabe el navegador. Ahora compara contra `GET /api/admin/push/dispositivos` usando una **huella** (hash del endpoint, no el endpoint — es una credencial) y muestra un tercer estado: "este dispositivo cree que está activado pero el servidor no lo conoce".

### Etapa 3 (segunda mitad) — fichas de clientes ✅ código terminado (HU-25)

Sección "Clientes" en el panel, ficha dentro del detalle del turno, e insignias de color en la grilla. Todo verificado en el navegador, en los dos temas y en ancho de celular.

**Lo que se construyó:**

- **Identidad por teléfono normalizado** (`utils/telefono.ts`, ya existía desde la Etapa 2): dos reservas con el mismo número son la misma persona, sin adivinar nombres. La ficha se resuelve dentro de `crearTurno` —el único lugar por el que pasan la reserva de la web y la carga manual— así que ninguna vía puede quedarse sin ficha por olvido.
- **Tablas nuevas:** `clientes` (`telefono_e164` unique, `apodo`, `nombre`, `notas`), `etiquetas` (`nombre` unique + `color` hex) y `cliente_etiquetas` (M-N), más `turnos.cliente_id` nullable.
- ⚠️ **`turnos.cliente_telefono` sigue guardando el número tal como lo escribió la persona** y `clientes.telefono_e164` la forma canónica. No es duplicación: uno es para que Ariel lo lea y llame, el otro para comparar identidades. Mismo criterio que el snapshot del servicio.
- **Las etiquetas son insignias**: círculo del color que elige Ariel + el texto que él escribe. Solo el círculo en la grilla, círculo + nombre al abrir el turno.
- **Etiqueta automática "Nuevo"**: se la pone el sistema a toda ficha recién creada, para que Ariel sepa que a esa persona no la tiene fichada. ⚠️ Se busca por `etiquetas.clave = 'cliente_nuevo'`, **no por el nombre**: Ariel la puede renombrar y recolorear sin romper el automatismo. Se pone una sola vez (al crear la ficha) y **no se saca sola** — la saca él, que es el gesto de "ya la conozco". Si la borra, los clientes nuevos dejan de marcarse y nada más falla; la pantalla de etiquetas avisa cuál es la automática.
- ⚠️ **El anillo de la insignia usa `tinta` (el color del texto), no un gris fijo.** Ariel elige el color libre, así que tarde o temprano va a elegir uno casi igual al fondo. Como `tinta` contrasta contra la superficie por definición en los dos temas, el anillo también. Verificado con `#ffffff` y `#000000` en claro y en oscuro.
- **`PATCH /api/admin/turnos/:id/telefono`** — le carga el número a un turno que se guardó sin él (HU-08) y lo engancha con su ficha. Sin esto, todos los turnos que Ariel carga con la persona enfrente quedaban fuera de las fichas para siempre. Endpoint propio y no dentro del `PATCH` de turno: aquel mueve el turno y revalida disponibilidad, esto solo completa un dato de contacto.
- **No se integra Drive por OAuth**: lo que le servía de Drive era el acceso multiplataforma, y la app web ya lo es. ⚠️ **La exportación a CSV se construyó y después se sacó a pedido de Ariel** (endpoint, servicio, cliente de API y test incluidos, no solo el botón). El motivo por el que existía —"llevarse los datos"— resultó ser un problema que él no tiene: consulta las fichas en el panel, al lado del turno.
- **Backfill:** `npm run backfill:clientes`. Es idempotente. ⚠️ **Sigue pendiente en producción.** Al 21/8/2026 queda 1 turno con teléfono y sin ficha, de 14 en total; el resto la tiene porque `crearTurno` se la creó al reservar. (La medición vieja de "17 turnos en 3 fichas" era de la base de desarrollo, que ya no existe.)

**Dos cosas que se encontraron mirando la pantalla, no compilando:**

- ⚠️ **Las insignias abajo del servicio quedaban cortadas.** Un turno de 20 minutos son 34 píxeles: entran dos renglones, no tres. Van en el mismo renglón que el nombre, y el que cede espacio es el nombre (que ya se recorta con puntos suspensivos).
- El modal de turno se quedaba con la copia vieja: al cargarle el teléfono, seguía ofreciendo cargarlo. `AgendaPage` ahora relee el turno abierto de la agenda en cada render en vez de usar el snapshot del click.

**Colores de la agenda, todos como tokens:**

- **El color dice el estado y nada más**: miel próximo, verde realizado, rojo ausente, iguales en los dos temas. ⚠️ `ausente` era un neutro en la grilla y un ámbar-naranja en la vista Día — el mismo estado con dos colores según dónde se lo mirara.
- **`ahora` (rojo)** — línea horizontal a la hora actual + **la hora del margen izquierdo en rojo** + borde de 3 px en el bloque en curso. ⚠️ **El turno en curso NO se tiñe.** Se probó pintado de rojo y estaba mal: mientras duraba, un reservado y un ausente se veían idénticos. ⚠️ El rojo estaba **hardcodeado como `red-500`**: mismo caso que los cinco colores que la v3 ya había pasado a tokens.
- ⚠️ La hora del margen se pinta solo si **hoy está entre los días visibles**: la columna de horas es una sola para toda la semana, y en otra semana señalaría una línea que no existe.
- **`useMinutosAhora`** le da a la línea su propio reloj. Sin eso dependía del refetch de la agenda, que con la pestaña oculta baja a 3 minutos — justo cuando volvés a la pestaña y la mirás.
- **`feriado` (violeta)** — tiñe el encabezado del día y raya el rato que el feriado se comió, distinto del rayado neutro de "ese día no abro". El globito dice qué feriado es. Antes los dos motivos se veían iguales.
- `turnoEnCurso` vive en `utils/fecha.ts` y lo usan las dos vistas: un turno marcado en curso en la semana y normal en el día sería peor que no marcarlo en ninguna. Usa la `horaFin` guardada, no la duración del servicio actual.

⚠️ **Los encabezados de la grilla: centrar en vertical NO alinea, mueve.** Con el nombre del feriado abajo, la columna con feriado tenía un elemento más y los días no alineaban. Con `justify-center` el problema se corrió: medido en el DOM, la línea del día quedaba 13 px más arriba en esas columnas. Lo que lo arregla es estructural — el segundo renglón existe en **todas** las columnas aunque esté vacío (`min-h`) y el bloque se apoya arriba.

**Decisiones de interfaz:**

- **Tocar un turno en la grilla abre su detalle, no el reprogramar.** Antes abría directo la acción menos frecuente de todas, y no había forma de ver quién era el cliente sin tocarle el horario. La vista **Día no se tocó**: ahí las acciones inline son lo que hace rápido el día a día.
- El botón dice **"Reprogramar"** y no "Editar" (HU-09 mantiene su nombre puertas adentro). Mecánicamente no es lo mismo que el reprogramar del cliente —acá se mueve el mismo turno, allá se crea uno nuevo enlazado— pero esa diferencia es del modelo de datos, no de lo que Ariel está haciendo.
- El **apodo manda sobre el nombre** en la grilla, en el detalle y en el listado.
- El código de colores de la planilla **mezcla dos ejes**: amarillo/naranja describe al *cliente*, azul/violeta describe *un pago puntual*. Van separados: etiqueta en el cliente, medio de pago por turno (Etapa 4).

### Etapa 3 (cierre) — login por email, roles y recuperación ✅ código terminado (HU-26)

**Se entra con el email.** `usuario` quedó solo como el nombre que se muestra: eran dos cosas distintas mezcladas en la misma columna.

**Dos roles.** Franco `super_admin`, Ariel `admin`. ⚠️ **La diferencia real es una sola: administrar cuentas.** Todo lo demás del panel *es* gestionar la peluquería y Ariel lo puede entero — conviene tenerlo escrito porque invita a buscar una segunda diferencia que no existe.

- El rol se lee **de la base** en cada request, dentro de la misma consulta que `requireAuth` ya hacía para `passwordChangedAt`. Sacarlo del token haría que cambiarle el rol a alguien no tenga efecto hasta 7 días después.
- La sección "Administradores" se esconde del nav y la ruta redirige, pero **eso es comodidad**: quien decide es `requireSuperAdmin`, que responde 403. Verificado llamando el endpoint con un token de rol `admin`.
- `PATCH /admin/administradores/:id/password` es **la recuperación que no depende del mail**. Escribe `passwordChangedAt`, así que cierra las sesiones de esa cuenta.
- Dos candados contra el mismo accidente: nadie se cambia el rol a sí mismo, y no se puede bajar al último `super_admin`.
- **Se pueden crear y borrar cuentas** desde la pantalla. El `DELETE` borra de verdad (nada referencia a `administradores`, mismo criterio que las etiquetas) y **las sesiones de la cuenta borrada mueren solas**: `requireAuth` da 401 cuando la fila del token ya no existe. Verificado. Ahí alcanza con "nadie se borra a sí mismo": el que llama es siempre `super_admin` y no puede ser el borrado, así que siempre queda uno.

**El token de reset no tiene tabla.** Es un JWT firmado con `JWT_SECRET` **+ el hash actual de la contraseña**: al restablecer cambia el hash y el token viejo deja de verificar. Un solo uso, sin tabla, sin job de limpieza. Vence a los 30 minutos. Hay 8 tests que fijan esa propiedad, incluido que dos links pedidos seguidos siguen valiendo los dos.

⚠️ **El botón "me olvidé la contraseña" se esconde solo si no hay mailer real** (`GET /api/auth/recuperacion-disponible`). Sin key de Brevo el mail se imprime en el log del servidor: el botón prometería un mail que no llega, justo cuando la persona ya no puede entrar. Mismo criterio que `whatsappEstaConfigurado()`.

**Sobre no dejar a nadie afuera:**

- La columna `email` es **nullable** a propósito: se agregó sobre una base con una cuenta ya creada, y ponerle un email inventado para satisfacer un `NOT NULL` habría sido escribir un dato falso en la única fila que importaba. El seed la completa desde `ADMIN_EMAIL` sin tocar la contraseña.
- ⚠️ **Una cuenta sin email no puede entrar.** El seed lo avisa con un warning al correr y la pantalla de administradores las marca en rojo.
- ~~**En la base de desarrollo hay dos cuentas de Ariel**~~ — **resuelto y cerrado (13/8/2026)**. Era un problema exclusivo de la base de desarrollo, que ya no existe. En producción hay **una sola** cuenta de Ariel (`admin`, con email) más la de Franco (`super_admin`, con email). Verificado con `run_sql`. No hay nada que decidir ni que borrar.
- ⚠️ **Cambiar la contraseña en el `.env` NO cambia la contraseña.** El seed solo crea cuentas; nunca pisa la de una que ya existe, porque si lo hiciera, correrlo en producción le resetearía la contraseña a Ariel a la que hubiera quedado vieja en una variable de entorno. Pasó de verdad y costó un rato de confusión: se cambió `SUPER_ADMIN_PASSWORD`, el login empezó a rechazarla y no había ninguna pista. **Ahora el seed lo avisa** comparando contra el hash guardado. Para cambiarla de verdad: "Mi cuenta" (pide la actual) o que el super admin la fije desde "Administradores".
- Las variables nuevas van en `.env`: `ADMIN_EMAIL`, `SUPER_ADMIN_USUARIO`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`. El mail real de Ariel ya está cargado en el `.env` de desarrollo; **no se escribe acá** — este archivo se versiona en un repo público y es el dato personal de un tercero, que además no hace falta para trabajar (quien lo necesita lo tiene en el `.env`).
- ⚠️ **Un email ya cargado no se podía cambiar por ningún lado** — el seed solo lo completa cuando está vacío. Como el login es por email, un mail mal tipeado dejaba la cuenta inutilizable sin entrar a la base. Se agregó `PATCH /admin/administradores/:id` y el botón "Datos" en la pantalla de administradores. **Sí funciona sobre la cuenta propia**, al revés que los de contraseña y rol: corregirse el mail no es un privilegio abusable, y prohibirlo dejaría al super admin sin arreglar su propia dirección.

**La deriva de las migraciones quedó arreglada de raíz.** `PushSuscripcion.updatedAt` ahora declara `@default(now())`, que es lo que la base ya tenía desde `diagnostico_push`. Antes cada diff emitía un `DROP DEFAULT` que había que borrar a mano — pasó en `fichas_de_clientes` y volvió a pasar acá. Ahora el diff sale limpio.

⚠️ **`prisma migrate dev --create-only` falla contra Neon** ("environment is non-interactive"): no consigue shadow database. El reemplazo que funciona es `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`, leer el SQL, escribirlo a mano en `prisma/migrations/<timestamp>_<nombre>/migration.sql` y aplicar con `migrate deploy`. El ritual de leer el SQL antes de aplicar no cambia.

### Etapa 4 — cobros ✅ código terminado (HU-27)

Era la única etapa **sin historia de usuario escrita** —"Precios" figuraba textualmente en la lista de fuera de alcance— así que las reglas se decidieron con Franco antes de codear y quedaron en HU-27. Lo que se decidió: se registra lo ya cobrado (nada de cobro online), el disparador es el botón "Realizado", el precio vive en el servicio y **el cliente no lo ve nunca**, y hay una sección "Cobros" aparte.

**Lo que se construyó:**

- **`servicios.precio`** — pesos enteros, **nullable** (`null` = "todavía no le puse precio", que no es `0`). ⚠️ Cuando se construyó esta etapa era un **dato interno**; el 14/8/2026 pasó a salir por la API pública, ver "Reglas de negocio clave". El mapeo campo por campo de `getServiciosPublico` se conservó igual: no estaba ahí para proteger a `precio` en particular, sino para obligar a decidir dato por dato qué se publica.
- **Tres columnas en `turnos`** (`medio_pago`, `monto_cobrado`, `cobrado_en`), no una tabla `pagos`: hay un pago por turno, sin parciales ni historial, y una tabla sería estado desincronizable para conseguir lo mismo. Mismo criterio que el token de reset sin tabla.
- ⚠️ **`monto_cobrado` NO es un snapshot de la reserva**, al revés que `servicio_duracion_snapshot`. La duración se congela porque decide la disponibilidad; el precio no afecta nada hasta que se cobra, y con inflación un turno de hace tres semanas se cobra al precio de hoy. Se copia del precio actual al cobrar y Ariel lo puede pisar.
- **`MedioPago` es un enum de cuatro** (`efectivo`, `transferencia`, `mercado_pago`, `tarjeta`), no una tabla configurable como las etiquetas: acá el conjunto es cerrado y el desglose necesita categorías fijas para sumarse.
- **El cobro viaja dentro del `PATCH /admin/turnos/:id/estado`**, no en una llamada aparte: para Ariel es un solo gesto, y partirlo dejaría la puerta abierta a que el segundo request falle y el turno quede marcado sin cobro en silencio.
- ⚠️ **Se puede marcar Realizado sin registrar el cobro**, y por eso existe `PATCH /admin/turnos/:id/cobro`. Sin ese endpoint, un turno marcado a las apuradas quedaría fuera de los totales para siempre — el mismo agujero que tapó `PATCH …/telefono` en HU-25. Registrar dos veces corrige, no duplica.
- **La regla "solo se cobra un turno realizado" vive en un solo lugar** (`esCobrable` en `turnos.service.ts`), usada por el schema del request y por los dos caminos del service. Verificado por API: `ausente` + cobro da 400, cobro sobre ausente da 409, monto con decimales da 400.
- **Sección "Cobros"** con atajos Hoy/Semana/Mes más rango libre, total, desglose por medio y la lista de turnos. ⚠️ **Los realizados sin cobro se cuentan aparte y no se suman al total**, y la pantalla lo dice: un total al que le faltan turnos sin avisarlo no cierra contra la caja y no hay forma de saber por qué.
- **Desde la lista de Cobros se registra o corrige el cobro** (pedido de Ariel): la fila entera abre el mismo modal. Es la pantalla donde se ven juntos los pendientes, así que sin esto señalaba el problema y obligaba a ir a buscar cada turno a su día. Para eso `ModalCobro` pide `TurnoACobrar` —solo lo que usa— en vez de un `TurnoAdmin`, y el DTO de cobros manda `estado` y el `servicio` como objeto: el **id** es el del servicio de hoy (de ahí sale el precio) y el **nombre** es el snapshot de la reserva.
- **El orden del nav es Agenda · Cobros · Clientes · Horarios y servicios · Mi cuenta**, elegido por Ariel: sigue su día.
- **`ModalTurno` lleva las cuatro acciones** (Realizado · Ausente · Reprogramar · Cancelar), con la misma jerarquía que `FilaTurno`. Tenía solo las dos últimas y era un agujero: desde la grilla semanal no se podía cerrar un turno sin cambiar a la vista Día. "Realizado" abre el cobro (que marca y cobra de una); "Ausente" no abre nada.
- ⚠️ **La foto del servicio vive en `servicios.foto`, no en un mapa por nombre en el frontend.** Estaba indexada por el **nombre exacto** en `Landing.tsx`, y era un defecto real: el nombre lo edita Ariel desde el panel (HU-13), así que renombrar "Corte clásico" le borraba la foto en silencio. Mismo error que el proyecto ya había evitado en HU-25 al no usar el nombre del cliente como identidad. La migración `foto_de_servicio` traspasó el mapeo a la base una única vez; de ahí en más el nombre es libre. **Verificado renombrando un servicio y viendo que la foto sobrevive.**
- `foto` **sí** sale por la API pública (es lo que se dibuja en la landing) y `precio` **no**. Que dos columnas nuevas del mismo modelo terminen una adentro y otra afuera es justamente lo que el mapeo campo por campo de `getServiciosPublico` obliga a decidir.
- ~~**Ariel no elige la foto desde el panel.** Se asigna en la base o en una migración~~ — **ya no vale desde el 16/8/2026 (HU-29)**: Ariel sube la foto desde el panel, incluida la de un servicio que acaba de crear. Sigue sin estar en los schemas de crear/editar, pero por otro motivo: va por `PUT /admin/servicios/:id/foto`, porque un archivo y un formulario de texto no comparten ni el tamaño de cuerpo ni los errores.
- El `onError` del `<img>` cae a la foto de stock cuando el archivo no existe: una genérica es un default, una imagen rota parece un sitio abandonado. Cubría a "Corte de Pelo mujer" mientras le faltaba el archivo; desde el 11/8/2026 `servicio-corte-mujer.jpg` **ya está subido** y los cuatro servicios tienen su foto propia. El respaldo queda igual, para el servicio nuevo al que todavía no se le puso ninguna.
- ⚠️ **En los cobros la base filtra pero la suma se hace en la aplicación**, al revés del reflejo habitual. El motivo: la pantalla ya devuelve la lista de turnos del período, así que un `groupBy` sería un segundo viaje a Neon para derivar algo que ya está en memoria. De paso `resumirCobros` queda pura y con 7 tests.

**Lo que se decidió mirando la pantalla:**

- **La marca del cobro en la grilla es un signo, no un color** (`$` gris cobrado, `$?` ámbar pendiente). El color del bloque dice el estado y nada más (HU-23); pintarle el cobro encima sería repetir el error de la planilla, donde un mismo color quería decir dos cosas. Va en el renglón del servicio, no en uno propio: medido en el DOM, un turno de 20 min mide 34 px con 32 de contenido — el tercer renglón no entra, exactamente como pasó con las insignias.
- **El cobro pendiente también se completa desde la vista Día**, no solo desde el detalle de la grilla. Las filas del día no abren ningún modal (a propósito), así que sin eso Ariel tendría que irse a la vista Semana —la que no usa en el celular— para arreglar un cobro.
- ⚠️ **Un monto no va nunca en `font-hero`.** Playfair dibuja el `$` con **doble barra**, que es la convención del dólar; el peso argentino lleva barra simple. El carácter que devuelve `Intl` para `ARS` es el correcto —engaña el glifo, no el texto— y estaba en el total de Cobros, el número más grande de la pantalla. Cormorant, Lora y la del sistema lo dibujan bien. Anotado también en `utils/dinero.ts`.
- ⚠️ **En la lista de Cobros el monto y el medio se alinean a la izquierda en celular.** Cuando la fila envuelve, `text-right` alinea contra un bloque que se encoge al contenido: el monto quedaba con distinta sangría en cada fila según cuál texto fuera más largo. Solo se ve a ancho de celular.

~~**Pendiente y no es código:** sentarse con Ariel a cargar el precio de cada servicio.~~ **Hecho.** Verificado contra producción el 21/8/2026: los **cuatro** servicios activos tienen precio (Corte clásico $16.000, Corte + Barba $25.000, Barba $10.000, Corte de Pelo mujer $20.000) y los cuatro tienen foto propia. ⚠️ Lo que sí conviene repasar cada tanto con él: **el cliente ve esos precios en la web** desde el 14/8/2026, así que uno desactualizado es peor que ninguno.

### Cierre de la v3 — dos pedidos de Franco (11/8/2026) ✅

**1. La tolerancia al cierre, que resultó no existir.** El pedido era sacarla; el código nunca la tuvo. Verificado contra la base de desarrollo, no solo leyendo: un martes (cierra 20:00) el último Corte de 20 min sale 19:40 y el último Corte+Barba de 30 min sale 19:20, porque 19:40 terminaría 20:10. Lo único mal era **la línea de este documento** que hablaba de "10 minutos de margen": ya está corregida arriba. Se agregó un test que fija los **dos** bordes juntos —el que cierra justo entra, el que se pasa no— porque fijar uno solo deja lugar a redondear el otro.

**2. La flechita de atrás de Chrome parecía desloguear.** No deslogueaba: el token nunca se borraba. `LoginPage` navegaba al panel con un *push*, así que `/admin/login` quedaba en el historial y el botón de atrás lo traía de vuelta. Ariel veía el formulario y daba por hecho que lo había echado — tocando "adelante" volvía al panel sin tipear nada, que es la prueba de que la sesión seguía viva.

- Se arregló con **las dos cosas, no una**: `navigate(..., { replace: true })` en `LoginPage` y en `RestablecerPage`, y además un **guard** en `LoginPage` que redirige al panel si ya hay token válido. El `replace` cubre el login de recién; el guard cubre el favorito al login, la pestaña vieja y cualquier entrada de historial de una sesión anterior. Es el espejo exacto de `RequireAuth`.
- ⚠️ El guard va **después de los hooks** (`useQuery`/`useMutation`): React los pide siempre en el mismo orden, así que el corte por sesión activa no puede ir arriba de todo.
- No hay riesgo de rebote infinito: el guard y `RequireAuth` preguntan lo mismo (`getTokenValido`). Si el token es válido para el navegador pero el backend lo rechaza, el 401 de `api/client.ts` lo borra y recarga — el guard ya no lo ve.
- El "Cerrar sesión" de `CuentaPage` también pasó a `replace`: sin eso rebotaba igual (lo ataja `RequireAuth`), pero el rebote se veía.
- Verificado en el navegador con una sesión real: entrar a `/admin/login` logueado cae en la Agenda, atrás lleva a la landing con el token intacto, adelante vuelve al panel, todos los requests 200 y cero errores de consola. Después de salir, atrás **no** muestra el panel.

### Limpieza de la landing — Productos y Beneficios (13/8/2026) ✅

Pedido de Franco: sacar Productos, **comentar** Beneficios, y que la landing sea el turnero y el selector de servicios. Todo vive en `frontend/src/components/Landing.tsx` y es **puro frontend** — no hay tabla, ni endpoint, ni línea en `Docs/` para ninguna de las dos secciones. Eran arrays hardcodeados.

⚠️ **La landing no es una ruta.** Es el paso 1 del wizard de `ReservarPage`, que vive en `/` (por eso "volver al inicio" resetea el wizard en vez de navegar). Cambiar la landing es recortar ese paso, no crear una página.

**Productos se borró de verdad**: la constante, la sección, `ProductoCard`, el botón del nav y las cuatro fotos `/imagenes/producto-*.jpg`. La peluquería no vende productos, así que era una vidriera inventada. Si vuelve, está en el historial de git.

⚠️ **Beneficios está comentado, no borrado, y son TRES bloques que van juntos**: la constante `BENEFICIOS`, la sección oscura dentro del `return` y el componente `BeneficioCard`. Ariel pidió sacarlo y Franco lo quiere conservar para poder volver a mostrarlo sin rehacerlo. **Las tres fotos `/imagenes/beneficio-*.jpg` NO se borraron** por el mismo motivo: sin ellas, descomentar no alcanzaría para que la sección vuelva a verse. La nota que explica esto vive arriba de la constante, en el código.

- La sección oscura no necesita un `<hr>` propio al volver: su fondo la separa sola del contacto.
- Quedaron **2** separadores en vez de 3, sin dos seguidos. Medido en el DOM: `header 0→137`, hero `137→865`, `hr 865`, `#servicios 866→1588`, `hr 1588`, `#contacto 1589→2401`, `footer 2401→2610`. Contiguo, sin huecos — las secciones borradas no dejaron espacio muerto.
- El nav quedó en **Servicios · Contacto · Reservar turno**.

**Verificado contra producción**, no solo compilado: los 4 servicios activos se dibujan con sus 4 fotos propias (las cuatro con `naturalWidth > 0`, o sea que **ninguna cayó al respaldo de stock**), y el HTML renderizado no contiene la cadena "producto" ni "beneficio" en ningún lado — que es la prueba de que los bloques comentados no se filtran.

⚠️ **Beneficios volvió el 14/8/2026** (ver abajo), así que la parte de "está comentado" de esta sección ya no vale; Productos sigue borrado.

### Ajustes de Ariel (14/8/2026) — siete pedidos de Franco

Siete cosas que salieron del uso real. Código terminado, migraciones aplicadas.

0. **La grilla se re-ancla a lo agendado** — ver la regla en "Reglas de negocio clave". Es el cambio con más efecto diario de todos: con servicios de 15 y 30 minutos sobre una grilla de 20, el sistema le estaba escondiendo a Ariel ratos que tenía libres.

1. **Turnos en horarios pasados** (HU-08 ampliada) — ver la regla en "Reglas de negocio clave". Lo caro de esto no fue el flag sino **no aflojarle nada al cliente**: la ruta pública no cambió de firma, el default de `permitirPasado` es `false`, y hay un test espejo que se rompe si alguien lo invierte. Verificado por API: el `POST` público sobre una hora ya pasada sigue dando 409.
2. **Un realizado no se pisa** — regla nueva pedida por Franco, en la aplicación y en el `EXCLUDE`. `ausente` sigue liberando el rato.
3. **Precio del lado del cliente** — enmienda a HU-27.
4. **Beneficios volvió**, con el título "Beneficios de venir a este salón" y el primer beneficio cambiado a **"Gel modelador"** con `/imagenes/gel.jpeg`, que es el único producto que Ariel vende. ⚠️ La foto es un **flyer publicitario vertical (651×1280) con el precio impreso**: entra bien en la tarjeta `aspect-[4/5]` porque el recorte de `object-cover` se come justo las bandas negras de arriba y abajo, pero **el precio del flyer va a quedar viejo** y su paleta rojo/azul no es la del sitio. Está así porque es la foto que pasó Franco.
5. **"Color" borrado de verdad** — fila + `seed.ts`. El hero pasó a decir "Corte, barba y **estilo**".
6. **Teléfono: una sola regla en las tres puertas** — ver "Reglas de negocio clave".

Además: **selector de fecha en la agenda** (`<input type="date">` entre las flechas y "Hoy") y **"Ver ese día"** en el buscador de turnos, que hasta ahora te decía dónde estaba el turno y no te llevaba. ⚠️ **La fecha NO va a la URL**, y el motivo está comentado en `AgendaPage`: sería el primer `useSearchParams` del proyecto y sembraría entradas de historial en el panel — y el botón "atrás" ya confundió a Ariel una vez.

🚧 **Lo que quedó sin verificar en pantalla:** todo el panel de admin (el pasado, el origen `presencial`, el selector de fecha, "Ver ese día"). No se pudo entrar: tipear la contraseña de Ariel no es algo que Claude deba hacer. Lo tiene que probar Franco.

### Límite de reservas por cliente (15/8/2026) — HU-28 ✅ código terminado

Franco pidió impedir que una persona le llene la agenda a Ariel, ahora que el sistema no cobra
seña. **No había ninguna defensa**: ni rate limit, ni tope por teléfono, ni horizonte máximo.
Quedaron las dos reglas de la viñeta de "Reglas de negocio clave": 3 turnos por ventana móvil de
7 días y 90 días de horizonte, las dos solo para el cliente.

- **Cero migraciones**: una regla es un conteo y la otra una constante. No hubo que tocar el
  esquema ni correr el ritual contra producción.
- No se agregó índice sobre `turnos.cliente_id`: con 12 filas en la tabla y ~230 clientes por
  mes, la consulta no duele, y un índice pedía una migración sobre `turnos` — justo la tabla
  donde vive el `EXCLUDE` escrito a mano.
- ⚠️ **La carrera está aceptada**: dos requests simultáneos pueden pasar el conteo a la vez y
  dejar un turno de más. No se puso transacción a propósito — el daño real (dos personas sobre el
  mismo rato) ya lo impide el `EXCLUDE`, y acá lo peor que pasa es un cuarto turno.
- El defecto que apareció **mirando el código del frontend y no compilando**: `ReservarPage`
  ramificaba por status y no por `codigo`. Ver la viñeta en "Reglas de negocio clave".

**Verificado de verdad, sobre una branch descartable de Neon.** Como el backend local pega a
producción y ese día había turnos creados por Ariel, se creó una branch temporal
(`prueba-hu28-limite-reservas`), se apuntó `backend/.env` ahí, se probó a fondo y se borró. La
agenda real quedó intacta: 12 turnos y 7 clientes antes y después, cero turnos de prueba.
**Es el reemplazo de la base de desarrollo que ya no existe, y sirve para cualquier prueba que
escriba.** Lo que se comprobó por API: el 4º turno de la semana da 409, el de 7 días después
entra, cancelar libera el cupo enseguida, el límite es por persona (otro teléfono reserva igual
en la semana llena), reprogramar dentro de la propia semana funciona y pasado el horizonte da
409. En pantalla: el cartel sale **en el paso de datos sin perder el horario elegido**, con el
link de WhatsApp, sin errores de consola y sin scroll horizontal a 375 px.

⚠️ **Lo único que quedó sin probar por API es el espejo de Ariel** (que la carga manual no tenga
ninguno de los dos topes): `POST /api/admin/turnos` pide un JWT, y tipear la contraseña de una
cuenta no es algo que Claude deba hacer. Lo cubren el gate `!esAdmin` —una línea— y un test que
fija que los dos predicados se contradicen a propósito en la misma fecha.

⚠️ **Corrección al documento:** más arriba dice que la MCP de Neon tiene bloqueado
`get_connection_string`. El 15/8/2026 **funcionó sin problema**; era una limitación del momento,
no permanente.

### Fotos en fichas y servicios (16/8/2026) — HU-29 ✅ código terminado y verificado

Dos pedidos de Franco: fotos en la ficha del cliente además de las notas, y poder ponerle foto a
un servicio nuevo para que no quede el placeholder. Se sumó un tercero sobre la marcha: **poder
borrar las viejas**, para que el almacenamiento no se llene al pedo.

- ⚠️ **"Crear un servicio nuevo" ya existía** (`+ Nuevo servicio`, `POST /admin/servicios`). Lo
  único que faltaba de esa mitad era la foto. Vale releer antes de construir de más.
- Tabla `imagenes` nueva, con `CHECK` de dueño único y `UNIQUE` sobre `servicio_id`. **La
  migración salió limpia** (solo `CREATE TABLE` + FKs) y no tocó `turnos_no_solapamiento`;
  verificado contra `pg_constraint`, junto con que el `EXCLUDE` sigue en pie.
- **Compresión medida, no supuesta**: una foto de 3000×4000 y 1441 KB quedó en 675×900 y
  **153 KB** — 9× menos. El lado mayor se capa en 900 px conservando la proporción.
- **Se pudo entrar al panel sin usar la contraseña de nadie**, firmando un JWT de prueba con la
  clave local contra la branch descartable. Eso destraba lo que el 14/8 había quedado como "lo
  tiene que probar Franco": de acá en más el panel se puede verificar en el navegador.
- Verificado además: los rechazos (SVG, PDF, basura, base64 roto, sobrepeso), el tope de 5 con su
  borde, que borrar libera el cupo, que borrar con el id de otra ficha da 404 (el `where` va
  scopeado), que la foto subida gana sobre la estática y que al quitarla vuelve la estática, los
  headers de cache, los dos temas y 375 px sin desbordes. En la landing los 5 servicios cargan y
  **ninguno cae al stock**; la tarjeta del servicio nuevo mide exactamente igual que las otras.
- ⚠️ **Un defecto de copy que se corrigió de paso**: el modal de servicio decía *"Es tuyo: el
  cliente no lo ve en ningún momento"* sobre el precio, y eso era falso desde el 14/8/2026. Le
  estaba diciendo a Ariel que podía escribir cualquier cosa en un campo que ve todo el mundo.

✅ **La migración ya está en producción** (16/8/2026, pedida por Franco). Se construyó y se probó
sobre la branch descartable `dev-hu29-fotos`, que se borró al terminar, y recién después se aplicó
a producción con el ritual completo: leer el SQL, `migrate deploy`, y confirmar contra
`pg_constraint` que `turnos_no_solapamiento` sigue en pie. Los datos quedaron iguales antes y
después (12 turnos, 7 clientes, 4 servicios).

⚠️ Sin verificar: **HEIC de iPhone**. En teoría Safari lo decodifica y el canvas lo saca como
JPEG —por eso la compresión siempre exporta JPEG, sea lo que sea que entró—, pero no hay ningún
iPhone en el circuito de prueba. Si fallara, el síntoma es "no pudimos leer esa foto" al elegirla.

### Exportar la agenda a Excel (16-17/8/2026) — HU-30 ✅ mergeada y desplegada

Pedido de Franco: reordenar la barra de la agenda —"Cargar turno" afuera, el resto adentro de un
menú **"Más opciones"**— y sumar ahí una **exportación a Excel** con una hoja por semana y un
resumen final. La regla de negocio está en la viñeta de "Reglas de negocio clave"; acá va lo que
conviene saber antes de tocarlo.

- ⚠️ **Se usó `write-excel-file`, NO `exceljs`.** Se empezó por exceljs, que es la opción obvia, y
  se dio marcha atrás con el `npm audit` en la mano: arrastra **90 paquetes** y un aviso abierto
  en su `uuid` transitivo, y **este repo es público**. `write-excel-file` tiene **una sola**
  dependencia (`fflate`) y no agregó ningún aviso nuevo — el único que queda es el `nanoid` que ya
  estaba. Si alguna vez hace falta algo que no dé (imágenes, fórmulas), conviene revisar antes de
  volver a exceljs por reflejo.
- ⚠️ **`utils/excel.ts` importa la librería con `await import()` y no con un `import` arriba.** El
  paquete es ESM y este backend compila como CommonJS: con el import estático `tsc` corta con
  TS1479. La contracara es el `with { 'resolution-mode': 'import' }` del import de tipos. De paso,
  la librería recién se carga la primera vez que alguien exporta y no en cada arranque de Render.
- El servicio **no sabe nada de Excel**: `exportacion.service.ts` decide qué entra y cómo se
  agrupa, `utils/excel.ts` escribe el archivo. Es lo que permite testear "en qué hoja cae cada
  turno" sin generar un `.xlsx`.
- **Los montos van como número con formato de moneda de Excel**, nunca como texto ya armado: en
  una planilla una celda tiene que poder sumarse. Un turno realizado sin cobro deja la celda
  **vacía**, no en `0` — misma distinción que sostiene `formatearPesosOpcional` en el panel.
- ⚠️ **La hoja va agrupada por día y el color dice el estado** (pedido de Franco, 17/8/2026). La
  fecha dejó de ser una columna y pasó a ser la **banda** que abre cada bloque, con el subtotal
  del día alineado en la columna Monto; hay un test que fija que la suma de los días da el total
  de la semana. El color se pinta **solo en la celda Estado** —teñir el renglón entero taparía
  los montos— con los mismos tokens de HU-23: `#14682c` realizado, `#c62828` ausente, `#f5d020`
  pendiente, gris apagado el cancelado (que en la grilla ni se dibuja, así que no tenía color).
  ⚠️ **No se pinta por medio de pago**: es justo el defecto de la planilla de Drive que el
  proyecto ya decidió no heredar —un eje describía al cliente y otro un pago, en la misma celda.
- ⚠️ **La paleta de `utils/excel.ts` son los valores del tema CLARO, copiados a mano.** El
  backend no lee el CSS del frontend, y un Excel se abre siempre sobre fondo blanco: los valores
  del tema oscuro darían un archivo ilegible. Si se retocan los tokens de estado, hay que
  acordarse de este archivo.
- ⚠️ **Agrupar tiene un costo aceptado**: una planilla con bandas adentro no se puede ordenar ni
  filtrar sin romper la agrupación. Se eligió leerla, no pivotearla. La salida, si alguna vez
  hace falta, es volver a poner la columna "Día" en cada fila.
- ⚠️ **El nombre de cada hoja lleva el número de semana adelante** (`Sem 3 (11-15 ago)`). No es
  estético: Excel exige nombres de hoja únicos y con el tope de 425 días entran dos agostos de
  años distintos. Hay un test que lo fija.

**Verificado de verdad, y sin permiso especial: la exportación solo lee.** No escribe nada, así
que se pudo probar contra producción directamente, sin branch descartable.

- El archivo se **leyó de vuelta con un parser real** (`read-excel-file`, instalado con
  `--no-save` solo para eso y sin quedar en `package.json`), no solo inspeccionando el zip: 3
  hojas en orden, el `Resumen` último, los montos como números y no como texto, el apodo ganándole
  al nombre, el cancelado presente con su estado y el turno de lunes cayendo en su semana.
- **Y se miró de verdad**, que con colores no alcanzaba con leer el XML: `qlmanage -t` genera un
  PNG del archivo con Quick Look sin abrir Excel. Es la forma de ver la planilla como la va a ver
  Ariel — así se confirmaron las bandas, los badges de estado y los subtotales por día.
- **El cruce que importa:** exportar 2026 entero y pedir `GET /api/admin/cobros` del mismo rango
  dan lo mismo — total 56000, `sinRegistrar` 1 y el mismo desglose por medio. Es la prueba de que
  reusar `resumirCobros` sirvió para algo.
- Bordes por API: 425 días entra, 426 da 400; rango invertido, fecha basura y falta de parámetro
  dan 400; sin token, 401. Un período **vacío** devuelve un archivo válido con solo la hoja
  `Resumen` en cero, en vez de romper.
- En el navegador (con un JWT de prueba firmado localmente, el camino que estrenó HU-29): el menú
  abre, cierra al elegir, cierra con `Escape` y cierra al tocar afuera; los tres ítems abren lo
  que corresponde; el error real del backend llega hasta el cartel del modal; los dos temas y
  375 px sin scroll horizontal.

⚠️ **Un defecto encontrado midiendo el DOM, no mirando la pantalla:** el panel del menú es más
ancho que su botón, así que anclado a `right-0` crece hacia la izquierda. A 375 px la fila
envuelve y el botón queda pegado al margen izquierdo — el panel terminaba en **x = -4 px**, con la
primera letra de "Bloquear horario" cortada. Se ancla a la izquierda en celular y a la derecha de
`sm:` para arriba, que es donde el que se sale es el otro extremo.

⚠️ **`MenuDesplegable` es el primer listener a nivel `document` del proyecto** (`pointerdown` +
`Escape`). Hasta ahora lo único que cerraba "al tocar afuera" era el burbujeo de `onClick` de
`Modal.tsx`, que sirve para un overlay a pantalla completa y no para un panel flotante. La
limpieza del `useEffect` no es opcional: sin ella queda un listener vivo por cada apertura.

Ojo con una expectativa que **no** se cumplió: la barra a 375 px pasó de **tres renglones a dos**,
no a uno. Los dos botones miden 167 y 174 px y no entran juntos en los 327 px útiles.

### WhatsApp por link `wa.me` (21/8/2026) — el camino que no depende de Meta ✅

Pedido de Franco, con el motivo dicho: **puede que la conexión con la Cloud API no se pueda
hacer**, así que el aviso lo manda el cliente desde su propio WhatsApp con el texto ya escrito.
Es un link, no una integración: no toca el backend, no depende del token, y el día que la API
ande queda como respaldo para el envío que falle.

- ⚠️ **Los mensajes van por `api.whatsapp.com/send`, NO por `wa.me`, y eso no es capricho:
  `wa.me` rompe todo carácter que no entre en latin-1.** Su redirección decodifica el `text`
  como latin-1 y lo vuelve a encodear, así que **cada emoji sale convertido en `%EF%BF%BD`** —el
  rombito con el signo de pregunta— y es eso lo que recibe Ariel. Medido, no supuesto: mandando
  `A 👇 B é C` por `wa.me` llega `A � B é C`; la `é` sobrevive porque **sí** es latin-1, el emoji
  no. Y no alcanza con elegir un emoji "más chico": `⬇️` y `☝`, que son de 3 bytes y no de 4,
  también se rompen. Por la URL directa el `%F0%9F%91%87` llega entero. `WHATSAPP_URL` sigue
  siendo `wa.me` para los links **sin texto** (la landing, el botón de contacto), donde no hay
  nada que romper.
  - 🚧 **Falta una comprobación en un celular de verdad**: la página de respaldo de
    `api.whatsapp.com` **dibuja** el emoji mal en su vista previa aunque la URL lo lleve bien, así
    que su render no sirve de prueba. Lo que importa es lo que recibe la app.
- ⚠️ **`turnos.clienteNombre` pasó a salir por el DTO público** (`turnoADto`). Los cuatro
  mensajes empiezan con "soy ___" y la pantalla de gestión era el único lugar donde ese nombre no
  se había tipeado en la sesión: sin esto la cancelación y la reprogramación salían sin firmar.
  No abre un dato nuevo —el que tiene el link ya ve el turno entero y el nombre es el suyo—, al
  revés que el teléfono y el mail, que siguen siendo solo de admin. Es una **enmienda** a la nota
  de más arriba que decía que agregarlo no compensaba: compensa cuando el mensaje lo firma.
- ⚠️ **El de cancelación NO lleva el link** y termina en "Lo lamento.". Un turno cancelado no se
  gestiona: mandarle el link sería invitarlo a una pantalla donde no hay nada para hacer. Es la
  misma razón por la que el mail de cancelación no lleva el `.ics`.
- **`frontend/src/utils/mensajesWhatsapp.ts`** (nuevo) — los mensajes en un solo lugar, con
  el mismo criterio que `Docs/plantillas-whatsapp.md` del lado del backend: el texto no se
  escribe en el JSX. Es su espejo — allá los mensajes que el negocio le manda al cliente, acá
  los que el cliente le manda al negocio. `whatsappCon()` vive en `contacto.ts`, donde ya estaba
  el número.
- ⚠️ **El link de gestión viaja adentro del mensaje** (pedido de Franco). No es un secreto frente
  a Ariel: ve todos los turnos desde el panel. Y tiene un efecto lateral bueno — mandar el
  mensaje es también la forma de que al cliente le quede el link guardado en su propio chat,
  que es justo lo que hacía la pantalla de confirmación que se apagó.
- ⚠️ **El nombre del cliente NO está en la pantalla de gestión.** El DTO público (`Turno`) no
  trae `clienteNombre` y no se le agregó: publicar un dato personal de más por una línea de
  cortesía no compensa, y servicio + fecha + hora + link identifican el turno igual. Por eso
  `DatosDelTurno.nombre` es opcional — en `ReservarPage` sí va (lo tiene el formulario).
- ⚠️ **`encodeURIComponent` no es un detalle**: los mensajes llevan tildes, el `·` de los
  separadores, saltos de línea y una URL con `/`. Sin codificar el texto llega cortado en el
  primer `&`. Verificado con el ida y vuelta `encode`/`decode` en el navegador.
- ⚠️ **La redirección va con `location.href`, nunca con `window.open`.** Corre dentro del
  `onSuccess` de la mutación, o sea fuera del gesto del usuario, y ahí Safari bloquea la pestaña
  nueva. En el celular esto abre la app de WhatsApp y deja el navegador atrás con la página
  intacta. Hay un `redirigiendo` aparte de `isPending` porque entre que la mutación resuelve y
  el navegador se va hay un rato en el que el botón volvía a decir "Confirmar por WhatsApp",
  invitando a un segundo click que crearía un segundo turno.
- ⚠️ **El turno queda reservado en el click, no en el mensaje.** El botón dice "Confirmar por
  WhatsApp" pero lo que confirma es el `POST`; el mensaje es el aviso. Si el cliente no llega a
  mandarlo, el turno existe igual en la agenda. El texto de abajo del botón lo dice.
- ⚠️ **La pantalla "¡Listo, {nombre}!" está COMENTADA, no borrada** — `PasoConfirmacion` y
  `PedirMail`, más el estado `turnoCreado`, la rama del `paso === 'confirmacion'` y tres
  imports. **Son cuatro cosas que van juntas**, y la nota dentro de `ReservarPage` las enumera.
  Mismo criterio que la sección Beneficios de la landing: es la pantalla que corresponde el día
  que los avisos salgan solos, y rehacerla sería trabajo tirado. Va comentada línea por línea y
  no con `/* */` porque el bloque tiene comentarios JSX adentro.
- ⚠️ **En la pantalla de gestión hay UN botón por acción, no dos** (corregido el mismo día).
  "Cancelar turno" y "Reprogramar" hacen **las dos cosas de una**: primero el `PATCH` que
  cambia el turno de verdad —libera el horario, lo saca de la agenda— y recién con eso hecho
  abren WhatsApp para que el cliente avise. **Nunca al revés**: si abriera el chat primero, el
  que no llega a mandar el mensaje deja el rato bloqueado sin que nadie se entere. La primera
  versión ponía los botones de WhatsApp al lado de los online y eso era exactamente ese agujero.
- ⚠️ **`MotivoWhatsapp` distingue avisar de pedir, porque el tiempo verbal importa.**
  `confirmado`/`cancelado`/`reprogramado` avisan algo que el sistema **ya hizo** ("Cancelé mi
  turno por la web"); `pedirReprogramar` **pide**, y sale en la pantalla de elegir nuevo horario
  cuando ninguno de los que quedan le sirve. Mezclarlos sería el peor error posible acá: decirle
  "necesito cancelar" por un turno ya cancelado lo manda a cancelar algo que no existe, y
  decirle "cancelé" por uno que sigue en pie le deja el rato bloqueado creyendo que se liberó.
- ⚠️ **Pasados los 60 minutos NO hay botón de cancelar ni de reprogramar — tampoco por
  WhatsApp** (pedido de Franco, 21/8/2026). La primera versión ponía ahí dos botones
  "Cancelar/Reprogramar por WhatsApp", y estaban ofreciendo una acción que no ocurre: el que los
  tocaba mandaba un mensaje, se quedaba tranquilo, y el turno seguía en pie hasta que Ariel lo
  leyera. **En el resto de la pantalla un botón con esa palabra cancela de verdad**; que ahí uno
  igual no lo hiciera era la misma palabra queriendo decir dos cosas. Queda el cartel ámbar y
  los botones de `ContactoAriel` (WhatsApp + Llamar), que es HU-03 y es lo que de verdad puede
  pasar. Por eso tampoco existe un motivo `pedirCancelar`: no hay pantalla que lo use.
- ⚠️ **Al reprogramar, el mensaje lleva el link del turno NUEVO.** Reprogramar no mueve el
  turno: crea uno nuevo enlazado al viejo, así que el id cambia. Mandar el viejo le daría a
  Ariel un turno en estado `reprogramado`.
- ⚠️ **El botón genérico "WhatsApp" de `ContactoAriel` abre el chat EN BLANCO, y tiene que
  seguir así.** Precargaba "mi turno quedó confirmado" y estaba mal por dos motivos. Uno: el
  bloque dice "¿Necesitás hablar con Ariel?", o sea que el que lo toca quiere decir algo suyo, no
  volver a anunciar un turno del que Ariel ya se enteró. Dos, y es el que lo delató (Franco,
  21/8/2026, *"reprogramar manda el mensaje de confirmación"*): **esa pantalla es justo donde cae
  el que acaba de reprogramar**, así que el botón le ofrecía mandar una confirmación dentro del
  flujo de reprogramación, contando el turno como si fuera nuevo y sin decir que se movió. El
  botón de reprogramar en sí siempre estuvo bien — verificado dos veces, manda "reprogramé mi
  turno en la web". La confirmación se manda sola en el único momento que corresponde: al salir
  del formulario de reserva.
- Al reprogramar, el `navigate` al turno nuevo va con **`replace: true`**: el link viejo apunta a
  un turno que quedó `reprogramado` y ya no se gestiona, así que dejarlo en el historial es que
  el botón "atrás" lo traiga de vuelta — el mismo tropiezo que la v3 ya arregló en `LoginPage`.

**Probado de punta a punta sobre la branch descartable `prueba-wame-links`**, no contra la
agenda de Ariel. Los tres flujos completos, en el navegador y contra la base:

- **Reservar** → turno `reservado` en la base y `api.whatsapp.com` con el mensaje cargado. Y
  algo que solo se ve haciéndolo: **WhatsApp resolvió el número a "La Peluquería"**, o sea que
  el `+549…` de `contacto.ts` apunta de verdad a la cuenta de Ariel.
- **Reprogramar** → el viejo quedó `reprogramado`, el nuevo `reservado` con su `turno_origen_id`,
  y el mensaje llevaba el link del **nuevo**.
- **Cancelar** → quedó `cancelado`, y el mensaje sin link, terminando en "Lo lamento.".
- La segunda corrida (con los textos definitivos) fue sobre `prueba-wame-textos`, con
  `push_suscripciones` **vaciada en la branch** para no volver a hacerles sonar el celular.
- La rama de los 60 minutos vencidos, sobre un turno real ya pasado: los dos botones
  deshabilitados, **cero links de WhatsApp que prometan cancelar o reprogramar**, y el chat de
  `ContactoAriel` en blanco. Verificado leyendo el DOM, no solo mirando la pantalla.
- Producción quedó **intacta y verificada**: 18 turnos y 9 clientes antes y después, cero turnos
  de prueba. Cero errores de consola, 375 px sin scroll horizontal.

⚠️ **Un efecto lateral que conviene saber antes de volver a probar así:** la branch se copia con
la tabla `push_suscripciones` adentro, así que **los avisos push del turno de prueba salieron a
los celulares reales** (`web.push.apple.com → 201`). Los turnos son descartables; las
notificaciones que ya llegaron, no. Lo mismo con WhatsApp: el backend local tiene
`WHATSAPP_TOKEN` cargado e intentó los tres avisos por la Cloud API, que rebotaron con
`(#131030) Recipient phone number not in allowed list` — el número de prueba de Meta.

### Editar etiquetas, y el lado del cliente en mayúscula (4/9/2026) ✅

Tres pedidos de Franco antes de que la app salga al mercado. El primero era un bug real y
los otros dos son de presentación.

**1. "No puedo cambiar el color de una etiqueta, o no queda guardado."**

⚠️ **La causa, medida en el navegador y no deducida: el selector de color mandaba un PATCH
por cada movimiento del cursor.** El `<input type="color">` de cada fila estaba atado
directo al servidor (`value={etiqueta.color}`) y guardaba en el `onChange`, que en un
selector de color **corre continuo mientras arrastrás**, no al soltar. Un solo cambio de
color disparó **31 PATCH y 31 GET**, más los preflight de CORS: unos 90 requests. De ahí
salían los dos síntomas a la vez:

- *"no puedo cambiarlo"* — cada respuesta que volvía reseteaba el input, que está atado al
  valor del servidor, con el selector todavía abierto; y
- *"no queda guardado"* — los PATCH viajan en paralelo, así que **el último que elegís no
  es necesariamente el último que llega**. Contra localhost gana casi siempre; contra
  Render, con latencia de verdad, gana cualquiera.

El arreglo no es un debounce: es que **el color deje de ser estado del servidor mientras se
lo elige**. La fila tiene ahora un modo edición explícito (Editar → nombre y color en
estado local, con la insignia de verdad como vista previa → Guardar / Cancelar) y **un solo
PATCH con los dos campos**. Verificado: 31 movimientos de color más un renombre = **1
PATCH**, y en la base quedó exactamente el color elegido al final.

**2. "Si las borro no se eliminan."** ⚠️ **El backend siempre borró bien** —verificado por
API y contra la base—; lo que fallaba era el gesto. La confirmación aparecía **como dos
botones en el lugar donde acababa de estar "Borrar"**, así que tocar "Borrar" y seguir se
comía el segundo paso sin que nada lo delatara: la etiqueta seguía ahí, y desde afuera eso
se ve idéntico a un borrado que no funciona. Ahora es una banda propia que además dice qué
se lleva puesto ("Se la vas a sacar a 3 clientes"), y para eso `GET /admin/etiquetas`
devuelve un contador — ver `Docs/especificacion-api.md`.

⚠️ **Y de paso apareció un defecto que nadie había reportado**: borrar la etiqueta que
estaba puesta como **filtro** en Clientes dejaba el filtro apuntando a un id inexistente.
La lista quedaba vacía **y el chip para desactivarlo había desaparecido junto con la
etiqueta**, así que no había forma de volver salvo recargar. Lo suelta `onBorrada` en
`ClientesPage`.

**Cada fila tiene sus propias mutaciones** en vez de compartir las del modal. Eso da gratis
lo que antes se reconstruía comparando `variables`: el "Guardando…" y **el error caen en la
fila que falló**. El cartel de error del modal vive arriba de todo, así que un error sobre
la última etiqueta de una lista larga quedaba fuera de la vista — otra vez, indistinguible
de que no pasara nada.

**3. El lado del cliente en mayúscula, y el CTA en rojo.**

⚠️ **El panel ya estaba entero en mayúscula** y eso no estaba escrito acá: Ariel lo pidió
por su vista, y se resuelve con `:root[data-panel='admin']` en `index.css` (más un piso de
16 px), con el atributo puesto por `useTemaAdmin` según la ruta. El lado del cliente hablaba
con otra voz. Ahora **los botones** (`BTN_OUTLINE`, `BTN_SOLIDO`, `BTN_ROJO`, `BTN_GHOST`)
y **el nombre del servicio en la tarjeta de la landing** van en mayúscula.

- Va en las constantes de botón y **no** con una regla global sobre `button` como en el
  panel, porque del lado del cliente **no** va todo en mayúscula: van los botones y los
  servicios, no los párrafos. Los links de texto ("Servicios", "Contacto", "Volver al
  inicio") quedan como están: son navegación, no acciones.
- Es `text-transform`, o sea **el dato no se toca**: en "Horarios y servicios" Ariel sigue
  viendo y editando el nombre tal como lo escribió. Mismo criterio que los campos que se
  tipean en el panel, donde la regla explícitamente deja los `input` en minúscula.
- ⚠️ `whitespace-nowrap` va junto con la mayúscula y no es decoración: el mismo texto ocupa
  más ancho en mayúscula y con `tracking-wide`, y a 375 px "Reservar turno" pasó a partirse
  en **dos renglones** en el encabezado. Un botón de dos líneas se lee como algo roto. Se
  vio midiendo, no compilando.
- **El CTA rojo**: token `--color-rojo` (#c0392b) y `BTN_ROJO`, en los **tres** botones
  "Reservar turno" de la landing. Es el mismo valor que `ahora` y `ausente` y **se declara
  aparte igual**, por la razón de siempre en esta paleta: comparten el rojo pero no el
  significado, y cambiarle el tono al CTA no tiene por qué tocarle la línea de la hora
  actual a Ariel. Contra blanco da 5.9:1, o sea que pasa WCAG AA.

**Verificado en el navegador y contra la base**, sobre la branch descartable
`prueba-etiquetas-4sep` (borrada al terminar): el bug del color reproducido **antes** del
arreglo (31 PATCH) y medido **después** (1 PATCH); el nombre y el color guardados juntos; la
confirmación mostrando el contador correcto (3, cruzado con un `count` en SQL); el filtro
soltándose solo al borrar su etiqueta; el 409 de nombre duplicado saliendo **en la fila** y
sin perder lo tipeado; 375 px sin scroll horizontal en el modal y en la landing; los tres
CTA midiendo `rgb(192,57,43)` sobre blanco y en una sola línea (186 px); y los cuatro
servicios con `text-transform: uppercase` pero el texto intacto en el DOM. Cero errores de
consola. 202 tests del backend y 20 del frontend en verde.

### Varias fotos, nota del día y sacar el Ausente (13/9/2026) ✅ en `desarrollo`

Tres pedidos de Franco. **Primer cambio hecho con la regla nueva**: rama `desarrollo`,
base `desarrollo`, nada en `main` ni en producción.

⚠️ **La migración `20260913120000_notas_del_dia` está aplicada SOLO en `desarrollo`.**
Cuando esto pase a `main` hay que aplicarla en `production` **antes** de que Render termine
de desplegar, o la agenda semanal va a pedir una tabla que no existe. El SQL es un
`CREATE TABLE` y nada más (verificado: no toca `turnos_no_solapamiento`).

**1. Varias fotos juntas en la ficha** (`FichaCliente.tsx`, sin cambios de backend).
- `multiple` en el input, y las fotos se suben **de a una, en fila**: cada una ya viaja
  comprimida y el endpoint recibe una por request, y diez en paralelo contra Render free es
  el mismo chorro que rompió el selector de color de las etiquetas.
- ⚠️ **Una foto que falla no corta el lote**: se anota y se sigue, y el cartel dice cuál
  quedó afuera. La galería se refresca después de cada una.
- ⚠️ La lista de archivos se copia **antes** de limpiar el input: `files` es la lista viva y
  vaciar `value` la deja en cero.

**2. La nota del día** (HU-32) — tabla `notas_del_dia`, `GET`/`PUT /admin/notas-del-dia`.
- **Solo en la vista Semana**, en un renglón entre la mañana y la tarde (`RenglonNotas` en
  `GrillaSemana.tsx`), una casilla por día de la grilla — que ya son solo los que trabaja.
  En la vista Día no aparece: lo pidió así Franco.
- ⚠️ **Se guarda al salir de la casilla o con Enter, nunca letra por letra.** Misma lección
  que el color de las etiquetas. Escape descarta, y para eso hay un `useRef`: el `blur` que
  dispara el propio Escape guardaría justo lo que se quería tirar.
- ⚠️ La casilla lleva `key={dia-textoGuardado}` en vez de copiar la prop al estado con un
  efecto: cuando la nota cambia en el servidor se vuelve a montar con el valor nuevo. No pisa
  lo tipeado porque la nota solo cambia al guardar, y guardar pasa al salir.
- Una sola consulta por semana, no una por casilla.
- ⚠️ **La nota se lee entera siempre**: es un `<textarea>` que baja de renglón solo al
  llegar al borde y **crece con el texto** (pedido de Franco). El renglón mide como
  **mínimo** `ALTO_PASO_PX` (72 px, lo de un renglón de 20 minutos) y la casilla más larga
  lo empuja; las vecinas se estiran con él (`min-h-full`) para que siga parejo. **Enter
  guarda y Shift+Enter baja de renglón** (15/9/2026), la convención de WhatsApp. ⚠️ Para
  probarlo en el navegador de Claude no sirve la tecla simulada: manda el `keydown` con
  `shiftKey` pero **no escribe el salto ni en un textarea pelado** —verificado con una
  casilla de control sin código de la app—. Se prueba poniendo el `\n` en el valor.
- ⚠️ **Al alto calculado hay que sumarle el borde.** `scrollHeight` mide contenido +
  padding, pero la caja es `border-box`: sin sumarlo la nota crecía y **igual quedaba
  cortada por 2 px**. Se encontró midiendo `scrollHeight > clientHeight`, no mirando.
  Verificado con una nota de 116 letras: 7 renglones, sin corte, en escritorio y a 375 px.

**3. Sacarle el Ausente** — ver la regla en "Reglas de negocio clave". En la vista Día y en
el detalle de la grilla aparece "¿Sacar ausente?" con "Pasar a reservado" y "Realizado"; Realizado abre el cobro
(`ModalCobro` trata un `ausente` igual que un `reservado`: marca y cobra en el mismo PATCH).
⚠️ La mutación de marcar de `AgendaPage` **no tenía `onError`**: un fallo no se veía en
ningún lado. Con este cambio el fallo dejó de ser teórico y el error ahora cae en la fila.

**Verificado de verdad**, en local contra la base `desarrollo`:
- Notas por API: guarda recortando espacios, edita, borra con vacío (también si no había),
  200 letras entra y 201 da `400`, fecha inválida `400`, sin token `401`. En pantalla: 5
  casillas (martes a sábado), escribir y Enter = **1 PUT**, Escape = **0 PUT** y vuelve el
  texto guardado, y la fila quedó en la base. La vista Día no tiene casillas.
- Ausente por API: ida y vuelta ausente ↔ reservado, ausente → realizado con cobro,
  realizado → reservado da `409 TURNO_NO_MODIFICABLE`, cobro con reservado da `400`, y el
  choque (B ausente, C en su rato) da `409 HORARIO_YA_OCUPADO` hacia reservado **y** hacia
  realizado. En pantalla: el ausente con rato libre pasa a reservado y el detalle muestra las
  cuatro acciones de siempre; el del choque muestra el aviso en el detalle y en la fila, y
  sigue ausente; Realizado abre el cobro.
- Fotos: 4 elegidas con una rota en el medio → 3 subidas, POST y GET intercalados (en fila,
  no en paralelo), el botón pasó por "Subiendo 1 de 4…" hasta "4 de 4…", y el cartel nombra
  `rota.jpg`.
- 375 px sin scroll horizontal en las dos vistas: el renglón de notas vive dentro del scroll
  propio de la grilla. `tsc -b --force` y `tsc --noEmit` limpios, 206 tests del backend y 20
  del frontend.
- Quedaron datos de prueba **en `desarrollo`**: turnos "Prueba…" el 16/9, dos notas y tres
  fotos en una de las fichas reales copiadas de producción. Producción no se tocó.

### Reservar sin mail y datos para transferir (15/9/2026) ✅ en `desarrollo`

Dos pedidos de Franco del lado del cliente. **Sin migraciones.**

1. **Sin mail en la reserva** — ver la regla en "Reglas de negocio clave". En pantalla se fue el
   campo "Email (opcional)" del paso de datos; en el backend, el campo de los dos schemas
   públicos y el endpoint de cargarlo después. De `ReservarPage` se borró `PedirMail`, que
   estaba comentado junto con `PasoConfirmacion`: su endpoint ya no existe, así que
   descomentarlo no habría funcionado. `PasoConfirmacion` sigue comentado.
2. **HU-33 — alias, CVU y titular para que el cliente pueda pagar por adelantado.** Los datos
   viven en `utils/contacto.ts`, junto al teléfono. El sistema no ve el pago: Ariel lo registra
   como Mercado Pago al marcar Realizado (HU-27, sin cambios).
   - ⚠️ **Van en el MENSAJE de WhatsApp, no en la pantalla del turno** (movidos el 16/9/2026,
     pedido de Franco). Primero se construyó como una tarjeta en `GestionTurnoPage` con botones
     de copiar; se sacó entera, junto con el componente `BotonCopiar`, que quedó sin uso.
     `LINEAS_PARA_PAGAR` en `utils/mensajesWhatsapp.ts` las agrega al final del mensaje, después
     de un renglón en blanco: *"Si querés pagar el turno por adelantado, acá tenés el alias 👇"*,
     los tres datos, y el cierre **"POR FAVOR MANDAR COMPROBANTE"** en mayúscula — el sistema no
     ve la transferencia, así que el comprobante es lo único que le avisa a Ariel que se pagó.
   - ⚠️ **Suena al revés y no lo es**: el mensaje lo manda el cliente, así que le está mandando
     a Ariel los datos de Ariel. El destino que importa es el **chat del cliente** — ahí le
     quedan guardados para cuando quiera transferir, sin volver a la web ni pedírselos. Es el
     mismo efecto lateral por el que el link de gestión viaja adentro del mensaje.
   - Solo en los dos mensajes de **confirmación** (el de a uno y el del grupo, ahí una sola vez).
     En el de cancelación no van —no hay turno que pagar— ni en el de reprogramación, donde el
     turno ya estaba sacado. Hay tests que fijan las dos cosas.

### Color por turno en la grilla (15/9/2026) — HU-34 ✅ en `desarrollo`

Pedido de Franco, junto con una verificación: **que nada marque Ausente solo**. Confirmado
mirando el código, no de memoria — no hay cron, ni `setInterval`/`setTimeout` en el backend,
ni dependencia de tareas programadas, ni servicio de cron en Render; las únicas escrituras de
`estado` son crear (`reservado`), cancelar, reprogramar y `marcarTurno`, que cuelga de
`PATCH /admin/turnos/:id/estado` con `requireAuth`. Un pendiente sin cerrar se queda
pendiente para siempre. El único `setInterval` del frontend es el reloj de la línea "ahora".

La regla del color está en "Reglas de negocio clave". Lo que conviene saber acá:

- Migración `20260915120000_color_de_turno` (`ALTER TABLE turnos ADD COLUMN color VARCHAR(7)`),
  aplicada **solo en `desarrollo`**. ⚠️ Va a producción **antes** de que Render despliegue esto,
  o el panel pide una columna que no existe. El diff salió con esa sola línea y no tocó
  `turnos_no_solapamiento`; confirmado contra `pg_constraint` después de aplicar.
- `PATCH /admin/turnos/:id/color` (`{ "color": "#c0392b" | null }`) y
  `GET /admin/turnos/colores-recientes`. El `null` es "sacale el color", así que el schema usa
  `.nullable()` y **no** `.optional()`: con `optional()` un body vacío por error se leería como
  "sacáselo".
- ⚠️ En el bloque de la grilla, **o pinta la clase de estado o pinta el color, nunca los dos**:
  con las dos cosas el estilo le gana a la clase igual, y quedaría un código donde hay que
  saber qué le gana a qué para entender de qué color se ve un turno.
- El selector guarda **con un botón**, no en el `onChange` — es la lección del color de las
  etiquetas (4/9/2026): `<input type="color">` dispara `onChange` mientras se arrastra el
  cursor. Los colores recientes sí guardan al tocarlos: ahí es un click, no un arrastre.

### Color y letra en la nota del día, y el bloque a la vista (24/9/2026) ✅ desplegado

Dos pedidos de Ariel, uno de cada lado.

- **Del lado del cliente, al elegir horario para un bloque** (HU-31) aparece un recuadro
  "Tus N turnos" con la hora exacta de cada uno. Algunos clientes leían la hora elegida como
  la de todos. ⚠️ **No se pintan los chips de la grilla que siguen**, que era la idea obvia:
  los chips son horas donde puede *arrancar* el bloque, no las de cada turno. Con duraciones
  mezcladas (Barba 15 + Corte 20) el segundo arranca 10:15, ese chip no existe, y se habría
  marcado el 10:20. El texto de "¿Cuántos turnos?" pasó a *"Si venís acompañado, podés
  reservar un turno para cada persona…"*.
- **La nota del día tiene color** (HU-32 ampliada), con la misma paleta de recientes que los
  turnos. `notas_del_dia.color` + `PATCH /admin/notas-del-dia/:fecha/color`, que da 404 si
  el día no tiene nota. El `PUT` del texto no toca el color; borrar la nota se lo lleva.
- ⚠️ **El selector de color es uno solo** (`components/admin/SelectorColor.tsx`) y lo usan
  el turno y la nota. Se sacó de `ModalTurno` en vez de copiarlo porque la parte delicada
  —guardar con un botón y no en el `onChange`— es justo la que una copia se olvida.
- **La letra de la nota es 20 px en negrita.** ⚠️ Va con `style`, no con `text-xl`: el piso
  de 16 px del panel pega en `body *` con más peso que cualquier clase de Tailwind.
- ✅ **Mergeado a `main` y desplegado el 24/9/2026** (commit `8aa8a6b`, Render y Vercel en
  vivo). La migración `20260924120000_color_de_nota` se aplicó en las **dos** branches: en
  `production` **antes** de pushear, por la connection string **directa** (sin `-pooler`), con
  el SQL leído primero (un `ADD COLUMN` y nada más). Después: `EXCLUDE` en pie, candado de
  migraciones libre, 126 turnos intactos, y la ruta nueva respondiendo `401` (no `404`) en
  Render. El build de Render no encontró nada que aplicar y no se colgó.
- ⚠️ **Defecto viejo que la letra más grande vuelve más visible:** el alto de la casilla se
  recalcula solo cuando cambia el texto, no cuando cambia el ancho. Si se achica la ventana
  (o se gira la tablet) con la nota a la vista, la última línea puede quedar tapada hasta que
  se recargue. Cargando la página ya en ancho de celular no pasa: medido, ninguna cortada.
- Quedaron datos de prueba **en `desarrollo`**: notas el 30/9 ("Traer cambio", azul) y el
  1/10 (rojo).

### El puntito al ritmo del push, y un mes en calendario (14 y 27/10/2026)

**El puntito de la agenda (14/10, desplegado).** Ariel medía el aviso contra el WhatsApp del
cliente: 4 y 9 minutos en los celulares, ~3 en la compu. ⚠️ **No es el servidor**: los logs
de Render muestran el push aceptado por Google 1 a 2 segundos después de cada reserva, y
`urgency: 'high'` sí viaja como header. Los minutos de los celulares son el ahorro de
batería de Android y se arreglan en el teléfono (Chrome en "Sin restricciones"). Los 3 de la
compu eran el refresco de fondo de la agenda, porque **la compu no estaba suscripta a los
avisos**. Ahora `sw.js` le avisa a las pestañas abiertas cuando llega un push
(`avisarALasPestanas` → `escucharAvisosDelServiceWorker`) y la agenda se pide en el momento;
el refresco de fondo bajó de 3 minutos a 1 como respaldo.

**Un mes completo al sacar turno (27/10, en `desarrollo`).** Reservar y reprogramar muestran
los próximos **30 días** (eran 14) en un calendario mensual (`CalendarioMes`), con flechas
entre los dos meses que tocan. Los modales de Ariel siguieron con la fila de botones hasta
el 2/12/2026, cuando pasaron a un mes y al calendario (ver más abajo); la elige la prop
`vista` de `GrillaHorarios`, default `'botones'`.

- ⚠️ **Lo que hizo falta de verdad fue el backend.** `calcularDisponibilidad` hacía 4
  consultas **por día y en fila**, y Render (Oregon) está lejos de Neon (São Paulo): 14 días
  tardaban **3 s** en producción y 31 tardaban **6 s**. Ahora carga el rango en 4 consultas
  (`cargarDatosDelRango`) y reparte las filas por día (`datosDelDiaEnRango`, con tests). En
  local 30 días pasaron a ~0,13 s.
- ⚠️ **La regla sigue siendo una sola**: el cálculo vive en `detalleDelDia`, y el día suelto
  de cada reserva (`obtenerDetalleDelDia`) y el rango solo cambian de dónde leen. Verificado
  contra `desarrollo` comparando los dos caminos en 411 días, con opciones de Ariel, días
  pasados, feriado de medio día y bloqueos de prueba (de varios días y parcial): 0
  diferencias.
- ⚠️ Un defecto encontrado **mirando la pantalla**: al pasar al otro mes, abajo seguían los
  horarios del día elegido en el mes anterior, y se leían como del mes a la vista. Ahora el
  calendario pone arriba de los horarios de qué día son.
- Quedó un turno de prueba en `desarrollo`: "Prueba Calendario", reprogramado del 3/11 al
  4/11 a las 11:00.

### Turnos fuera de horario (10/11/2026) — HU-35 ✅ en `desarrollo`

La regla está en "Reglas de negocio clave". **Sin migraciones**, así que pasar a `main` no
necesita el ritual contra producción.

**Verificado de verdad** sobre la base `desarrollo` (el jueves 12/11, que no tenía turnos):
- Por API: 13:00 y 13:20 seguidos → `201`; 13:10 pisando → `409 HORARIO_NO_DISPONIBLE`;
  12:40 (dentro de la mañana), 12:50 (cruza el cierre), 16:50 de 30 min (se pasa de las 17),
  17:30 (dentro de la tarde), 23:40 de 20 min (24:00) y un domingo → `409
  HORARIO_EXTRA_INVALIDO`; 16:40 que termina 17:00 justo y 23:39 que termina 23:59 → `201`;
  un día de hace más de 7 → `400`; sin token → `401`.
- El cliente no lo ve: la disponibilidad pública del día siguió siendo 10:00–12:40 y
  17:00–19:40, y un `POST /api/turnos` a las 13:50 dio `409`. La carga manual de siempre
  también lo rechaza: el rato extra solo se carga por su ruta.
- Un extra marcado Realizado con cobro aparece en `GET /admin/cobros`.
- En pantalla: el "+" debajo de las 12:40 en los cinco días y corrido a 13:50 en el jueves;
  cargar desde el modal lo baja a 14:20; el choque se avisa en el modal sin borrar el
  nombre; el aviso del tope ("terminaría a las 17:20 y a las 17:00 abre la tarde") apaga el
  botón. `ModalCargarTurno` sigue igual después de sacarle los campos.
- La vista Día **no tiene "+"**: tuvo uno ("Turno fuera de horario · 20:30", entre los
  turnos) y se sacó a pedido de Franco. Verificado después de sacarlo: cero botones en la
  vista Día del jueves, los seis extras listados como turnos comunes, y los diez "+" de la
  Semana intactos.
- ⚠️ **Los servidores que suelen estar en 3000 y 5173 en esta máquina son de otro proyecto**
  (Confluens), no de este. Para probar sin pisarlos, `.claude/launch.json` tiene
  `backend-3100` y `frontend-5180` (el frontend apunta solo a `localhost:3100/api` por
  `VITE_API_URL` en el entorno, que le gana al `.env`).
- ⚠️ Para firmar el JWT de prueba con `node -e`, `dotenv` 17 imprime un aviso por stdout que
  se pega adelante del token: usar `config({ quiet: true })`. Síntoma: `400` con cuerpo vacío
  en todas las rutas autenticadas.
- Quedaron turnos de prueba en `desarrollo` el 12/11: "Prueba Extra …" (13:00 realizado y
  cobrado, 13:20, 16:40, 20:00, 23:39) y "Prueba Pantalla" 13:50.

### Link por WhatsApp al cliente cargado a mano (10/11/2026) — HU-36 ✅ en `desarrollo`

Si el turno quedó con ficha, `ModalCargarTurno` y `ModalTurnoExtra` no se cierran al guardar:
muestran `PasoTurnoCargado` con "Mandarle el link por WhatsApp". El mismo botón está en
`ModalTurno` mientras el turno está `reservado`. Todo vive en
`components/admin/WhatsappAlCliente.tsx`. Puro frontend, sin migraciones ni endpoints.

- ⚠️ **El mensaje es `mensajeDeArielConfirmando`, en la voz de Ariel** ("Hola Juan, te
  confirmo tu turno:"), no el del cliente: aquel empieza "Hola Ariel, soy Juan" y mandado
  desde el teléfono de Ariel diría que Ariel es Juan. Franco eligió esto entre las dos
  opciones. Después del saludo es **idéntico** al del cliente (link, alias, comprobante), y
  hay un test que lo fija renglón por renglón.
- ⚠️ **El número sale de la ficha (`cliente.telefono`, `+549…`), nunca de
  `clienteTelefono`**, que está como lo tipeó Ariel y le falta el `54` y el `9`. Sin ficha no
  hay botón. `whatsappAlCliente` va por `api.whatsapp.com` y no por `wa.me`, por el 👇.
- Es un `<a target="_blank">`, no `location.href`: el toque es directo (no hay mutación en el
  medio), y así el panel queda donde estaba.
- El verde del botón es un token propio (`--color-whatsapp`, oscurecido para que el texto
  blanco se lea), aparte de `realizado` aunque se parezcan.

**Verificado en el navegador** contra `desarrollo`: cargar una Barba el viernes 13 a las 11:00
con el teléfono `351 555 1234` dejó la ventana en "Turno cargado" con el botón, apuntando a
`api.whatsapp.com/send?phone=5493515551234` (con el `9`) y con el texto "Hola Prueba Whatsapp,
te confirmo tu turno:" + el link de gestión + alias/CVU/comprobante. En el detalle de ese
turno, el mismo botón. En un turno sin teléfono no aparece, y aparece apenas se le carga uno
desde el detalle (`351 555 4321` → `5493515554321`). Quedaron en `desarrollo` "Prueba
Whatsapp" (13/11 11:00) y la ficha nueva de "Prueba Extra 13:20". "Prueba Extra 20:00" y "Prueba Extra 23:39" quedaron **cancelados** a propósito, para ver la tarde de esa semana sin extras. Y "Prueba Semana Siguiente" (19/11 20:00, Barba, cancelado), cargado desde el "+" de la columna de horas eligiendo el jueves. También "Prueba Sin351" (`15 555 9876`), "Prueba Local" (`555 4433`), "Prueba Publico" (14/11 11:00, `555 7788`) y el teléfono `15-555-2211` cargado a "Prueba Extra 16:40": los cuatro con ficha `+549351…`. 🚧 Sin probar en un
celular de verdad que la app de WhatsApp abra el chat con el texto.

### Avisar por WhatsApp al cancelar a mano (11/11/2026) — HU-37 ✅ en `desarrollo`

Cuando Ariel cancela desde el panel un turno **con ficha** (la fila de la vista Día o el
detalle de la grilla), sale `ModalTurnoCancelado` ("Turno cancelado" + "Notificar por
WhatsApp" + "Listo"). Puro frontend, sin migraciones ni endpoints.

- ⚠️ **El cartel lo dibuja `AgendaPage`, no el que canceló**: en la vista Día la fila
  desaparece apenas el turno queda cancelado, así que el cartel no tendría dónde vivir.
  `cancelarMutation` ahora recibe el `TurnoAdmin` entero (no el id) y `ModalTurno` avisa con
  `onCancelado`. Los dos llaman a `avisarSiTieneFicha`.
- El mensaje es `mensajeDeArielCancelando` (voz de Ariel, "tuve que cancelar" —desde el 4/12/2026 "cancelamos", ver HU-39—, como la
  plantilla `turno_cancelado_negocio`). **Sin link de gestión** —un cancelado no se gestiona—
  y con el `origin` de la web para reservar otro; sin alias. La línea "Si quieres puedes
  sacar otro turno aquí:" la eligió Franco tal cual. Hay tests que fijan las tres cosas.
- Mismo criterio que HU-36: número de la ficha (`cliente.telefono`, `+549…`), `<a
  target="_blank">` por `api.whatsapp.com`, y sin ficha no se ofrece nada.
- La cancelación en masa de CU-03 (bloquear un rango) **no** abre el cartel.

**Verificado en el navegador** contra `desarrollo`, con turnos del 18/11: cancelar desde la vista Día y
desde el detalle de la grilla abre el cartel con `phone=549351555661x` y el texto completo;
cancelar un turno sin teléfono no abre nada y el turno se cancela igual. Quedaron cancelados
en `desarrollo` "Prueba Cancelar 10:00", "Prueba Cancelar 10:40", "Prueba Cancelar Grilla" y
"Prueba Sin Ficha". 🚧 Sin probar en un celular de verdad.

### Asignar un cliente existente a un turno sin ficha (11/11/2026) — HU-38 ✅ en `desarrollo`

En el detalle de un turno sin ficha (`SinFicha` en `ModalTurno.tsx`) hay dos caminos:
**Buscar cliente** (`BuscarClienteParaTurno`, contra `GET /admin/clientes?buscar=`, desde 2
caracteres, 8 resultados) y **Cargar teléfono** (`CargarTelefonoDelTurno`, el de HU-25 de
siempre). Sin migraciones.

- `PATCH /admin/turnos/:id/cliente` → `asignarClienteAlTurno`. ⚠️ **El "sin ficha" va en el
  `where` del `updateMany`** (`clienteId: null`), no en un `if` antes: dos asignaciones a la
  vez pasarían el `if` las dos. 0 filas → `409 TURNO_YA_TIENE_FICHA`.
- ⚠️ **El turno toma el teléfono de la ficha** (`+` + `telefono_e164`): un turno con ficha y
  sin teléfono es lo que HU-25 dice que no existe. Con el `+`, `aE164` lo lee de vuelta como
  el mismo número (verificado: un `PATCH …/telefono` posterior cae en la misma ficha). El
  nombre del turno y la ficha **no se tocan**.
- ⚠️ Ojo con una diferencia que no es de este cambio: `PATCH …/telefono` **sí** pisa
  `clientes.nombre` con el del turno (`vincularCliente`, "es el nombre con el que se
  identifica hoy"); asignar no. Se vio en la prueba.
- Cambiarle la ficha a un turno que ya tiene una **no** está: Franco eligió el alcance chico.
- **La misma elección al cargar un turno nuevo**: `CamposClienteManual` (lo usan
  `ModalCargarTurno` y `ModalTurnoExtra`) arranca con "Buscar cliente" / "Cliente nuevo",
  marcado "Cliente nuevo". El buscador es uno solo, `BuscadorDeClientes.tsx`, y lo comparten
  las dos pantallas. ⚠️ **Elegir una ficha solo completa los campos** (el `nombre` de la
  ficha —no el apodo— y su teléfono `+549…`): el turno se engancha en el backend **por el
  teléfono**, como cualquier carga, así que no hubo endpoint ni campo nuevo. Usar el
  `nombre` y no el apodo importa: `vincularCliente` pisa `clientes.nombre` con el del turno.
  La marca "✓ Ficha de …" se mira contra el teléfono: si Ariel lo cambia, desaparece.
  Verificado: Barba el 19/11 10:00 cargada eligiendo "Prueba Cancelar Grilla" → misma ficha,
  una sola con ese número, y el paso "Turno cargado" con el botón de WhatsApp.

**Verificado** contra `desarrollo`: por API asignar → 200 con teléfono y ficha, repetir →
409, cliente inexistente → 404, turno inexistente → 404, sin body → 400 con mensaje en
castellano, sin token → 401. En pantalla: "Prueba Buscar" (18/11 12:20) buscado por `6611`,
asignado, y el detalle pasó a mostrar la ficha y el botón de WhatsApp. Quedaron en
`desarrollo` "Prueba Buscar" y "Prueba Asignar" (18/11, reservados). 🚧 Sin test unitario:
la función es solo base de datos y el proyecto no tiene tests contra la base.

### Un mes en los modales de Ariel, y la celda que no se tomaba (2/12/2026) ✅ en `desarrollo`

Pedido de Franco: cargar turnos **desde hoy hasta el mismo día del mes que viene** (el 2/12
llega al 2/1), y que tocar una celda de la grilla deje marcados ese día y esa hora. Sin
migraciones.

- ⚠️ **La celda ya pasaba día y hora; lo que fallaba era el rango.** `ModalCargarTurno`
  pedía 14 días, así que una celda más allá de eso abría el modal sin su día entre los que
  llegaban y no marcaba nada. Ahora la ventana sale de `ventanaDeCargaAdmin`
  (`utils/fecha.ts`): 7 días atrás → `sumarMeses(hoy, 1)`, y **si la celda cae más lejos,
  un mes alrededor de la celda** (Franco eligió que Ariel siga pudiendo cargar en cualquier
  fecha futura). `sumarMeses` cae en el último día del mes corto (31/1 → 28/2).
- **Si la hora de la celda no alcanza** para el servicio elegido, se avisa ("A las 12:40 no
  entra Corte + Barba (30 min)"). Antes se descartaba en silencio.
- El reprogramar de Ariel (`ModalEditarTurno`) también pasó a un mes (desde hoy, sin días
  atrás). Los dos modales usan ahora el **calendario** (`vista="calendario"`), que con
  `pasado` pinta en ámbar los días ya pasados y abre en el mes de hoy, no en el del primer
  día del rango.
- ⚠️ **Backend:** la ruta de Ariel acepta hasta **45 días** por consulta
  (`MAX_DIAS_RANGO_ADMIN`); la del cliente sigue en 31. Con 7 + 31 + 1 = 39 días, el 31 de
  antes daba 400.

Verificado contra `desarrollo`: la celda del 23/12 a las 11:20 y la del 13/1 a las 11:00
abren con día y hora marcados; enero llega hasta el sábado 2; el aviso de 12:40 sale y se va
al elegir 12:00; admin 39 días → 200, 46 → 400, público 32 → 400. 375 px sin scroll
horizontal, cero errores de consola. Quedó en `desarrollo` "Prueba Mes Adelante" (13/1 11:00,
Barba, reservado).

### Preguntar si se avisa por WhatsApp al reprogramar y al cancelar (4/12/2026) — HU-39 ✅ en `desarrollo`

Pedido de Franco. Puro frontend, sin migraciones ni endpoints.

- **Reprogramar** (`ModalEditarTurno`): con ficha, al guardar la ventana no se cierra y pasa a
  `PasoTurnoReprogramado` — "¿Querés avisarle por WhatsApp?" con "Sí, avisar por WhatsApp" y
  "No". El mensaje es `mensajeDeArielReprogramando` ("Hola X, reprogramamos tu turno para:" +
  servicio + fecha·hora **nuevas** + "¡Nos vemos!" + el link de gestión). ⚠️ El link es el
  **mismo id**: cuando reprograma Ariel se mueve el turno, no se crea uno enlazado. El turno
  del paso se arma con la fecha/hora que devuelve el `PATCH` sobre el `turno` que ya se tenía,
  que es el que trae la ficha. Sin alias: ya se lo mandaron al confirmar.
- **Cancelar** (HU-37): el cartel pasó de "Notificar por WhatsApp" / "Listo" a la misma
  pregunta con "Sí" / "No", y el texto a "Hola X, **cancelamos** tu turno:" y "Si querés,
  podés sacar otro turno acá:". La plantilla de Meta `turno_cancelado_negocio` no se tocó.
- Los dos usan `PreguntaAvisarPorWhatsapp` (en `WhatsappAlCliente.tsx`), así que la pregunta
  y los botones son uno solo.

Verificado en el navegador contra `desarrollo`: reprogramar "Prueba Aviso 10" del 10/12 10:00
al 11/12 11:00 mostró la pregunta con `phone=5493515556610` y el texto con la fecha nueva y
el link del mismo id; cancelar "Prueba Aviso 11" (10/12 11:00) mostró la pregunta con el
texto nuevo. Cero errores de consola, 59 tests del frontend. Quedaron en `desarrollo`
"Prueba Aviso 10" (reservado, 11/12 11:00) y "Prueba Aviso 11" (cancelado). 🚧 Sin probar en
un celular de verdad.

### Etapa 5 — cobro online (sin empezar, sin pedir)

Seña por Mercado Pago al reservar. **No lo pidió Ariel**; queda anotado porque es la continuación natural. Traería cuenta de MP, webhooks de pago, reembolsos al cancelar y qué hacer con un pago pendiente — o sea, trámites externos como los de WhatsApp. También quedaron afuera los pagos parciales, el historial de precios y la facturación.

## Forma de trabajo

Avanzar etapa por etapa. Cada etapa se valida con Franco antes de pasar a la siguiente. No generar grandes cantidades de código de una — proponer el plan primero.

⚠️ **Y todo eso pasa en la rama `desarrollo` y contra la branch `desarrollo` de Neon**, nunca en `main` ni contra la base que sirve Render. Ver la regla del principio del documento.

Además, para este proyecto:

- **Verificar de verdad, no solo compilar.** Los dos servidores locales y el navegador están a mano: medir los colores calculados, probar los endpoints con datos reales, mirar la pantalla. Varias cosas de la v3 se encontraron así y no con `tsc`.
- **Ritual de migraciones:** siempre `--create-only`, leer el SQL generado y **borrar cualquier línea que toque `turnos_no_solapamiento`** (el `EXCLUDE USING gist` está escrito a mano en la migración inicial y no vive en `schema.prisma`, así que Prisma puede emitir un `DROP CONSTRAINT` al diffear). Después `migrate deploy` y confirmar contra `pg_constraint` que sigue existiendo. ⚠️ **El ritual corre dos veces: primero contra `desarrollo` (la del `.env`) y después contra `production`**, pasándole su connection string por `DATABASE_URL` — ver la sección de branches. Aplicar solo en una deja el código desplegado buscando una tabla que del otro lado no existe.
- Si se toca `schema.prisma`, correr `npx prisma generate` — si no, `tsc` falla con tipos viejos. ⚠️ El cliente se genera en `backend/generated/` (gitignoreado) y **puede no estar** en un clon nuevo o después de limpiar: el síntoma es `Cannot find module '.prisma/client/default'` o un `PrismaClient` que pide un driver adapter. Se arregla con `npx prisma generate`, no tocando el código.
- **Para un script suelto contra la base, reusar `src/config/prisma.ts`.** El proyecto usa el driver adapter de Prisma 7 (`PrismaPg`), así que un `new PrismaClient()` pelado tira `instantiated without any options`. Y el script tiene que empezar con `import 'dotenv/config'` y envolver todo en una `async function main()`: `tsx` compila a CJS y rechaza el `await` de nivel superior.
- **El repo es público.** Los secretos van solo en `backend/.env` (gitignoreado), nunca en `.env.example`. Revisar el diff staged antes de commitear. Las variables `VITE_*` se compilan dentro del bundle público: nunca pueden ser secretas.
