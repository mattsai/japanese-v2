# Kawaii Nihongo owo - Narumero: Rediseño completo

Fecha: 2026-12-02
Estado: pendiente de aprobación

## Intención

La app (Next.js 16 static export + Capacitor 7 → APK Android) sirve para estudiar
japonés N5: verbos, adjetivos y kanji. Hoy funciona "a medias": los datos están bien
(108 verbos, 76 adjetivos, ~80 kanji, 32 tests verdes), pero la experiencia es mala:

- "Clasificar" recorre el catálogo en orden fijo (`splitIndex` 0,1,2… en `DynamicStudySpace.tsx`).
- Solo los verbos tienen "Me lo sé / No me lo sé"; adjetivos y kanji no se pueden clasificar.
- Todo vive en un archivo de 949 líneas, sin motion, con estilo plano.
- El SRS (`features/srs/scheduler.ts`) está escrito y testeado pero no se usa.
- `localStorage` se lee en el inicializador de `useState` → hydration mismatch en static export.
- Palabras largas (食べる) se parten en dos líneas en la tarjeta.

El usuario quiere la app rehecha: lógica correcta, todo aleatorio, las tres secciones con el
mismo flujo de clasificar/examen, y un diseño "Puffy Azul Natural" con motion y efectos.

## Goals

1. Un flujo idéntico para Verbos, Adjetivos y Kanji:
   - **Clasificar**: mazo de tarjetas en orden aleatorio; deslizar derecha = "Me lo sé",
     izquierda = "No me lo sé" (también botones). Se puede deshacer la última.
   - **Examen**: filtros Todos / Me los sé / No me los sé. Orden aleatorio, sin repetir
     hasta agotar la ronda; las opciones de respuesta también aleatorias.
   - **Repaso**: lo fallado vuelve más adelante en la misma ronda. Fallar una pregunta
     de examen mueve el ítem a "No me lo sé"; acertarlo N veces seguidas (default 3) lo sube a "Me lo sé".
   - **Mis marcas**: lista para corregir clasificaciones a mano.
2. Verbos: el examen pregunta formas conjugadas (las 16 targets actuales) con distractores
   del mismo verbo. Adjetivos y kanji: reconocimiento de significado (como hoy) + modo inverso
   (español → japonés).
3. Progreso persistente en `localStorage`, versionado (`v2`), leído en `useEffect` (sin
   hydration mismatch), con migración del estado de verbos actual (`verb-knowledge`).
4. Diseño "Puffy Azul Natural" (mockup aprobado, `.superpowers/brainstorm/.../puffy-natural.html`):
   - Fondo cielo `#a9d6f5 → #cfe7f7 → #f3f8fb`, nubes blancas que derivan lento.
   - Tarjetas crema `#fffdf8`, borde blanco 5px + contorno `#8db8dc` 2px + sombra sólida
     `#a9c9e6` + sombra difusa. Texto `#2f4f6e`, acento `#5b9bd5`, rosa `#fbe3ea/#b26580`,
     menta `#d4ece3`.
   - Japonés nunca se parte: `white-space: nowrap` + tamaño de fuente que se ajusta al ancho.
5. Motion (librería `motion`, ex framer-motion):
   - Swipe con drag físico, rotación, sello "ME LO SÉ!" / "NO ME LO SÉ" que aparece con el arrastre.
   - Tarjeta siguiente sube desde atrás (stack), transiciones entre secciones/pantallas.
   - Acierto: rebote + confeti pequeño (`canvas-confetti`). Error: shake suave.
   - Barra de progreso animada, contadores que cuentan.
   - Respeta `prefers-reduced-motion`.
   - Vibración háptica en Android vía `@capacitor/haptics` (no-op en web).
6. Pantalla de resultados al terminar un examen (aciertos, fallados, botón "repasar fallados").

## Non-goals

- No backend, no login, no Supabase (el ROADMAP lo menciona; queda para después).
- No IA.
- No nuevas secciones (gramática, kana) en este rediseño.
- No reescribir los catálogos; solo corregir datos que la auditoría encuentre mal.

## Anti-goals (falla aunque "funcione")

- Que algo vuelva a salir en orden fijo o predecible.
- Que una respuesta correcta se marque como incorrecta (formas duplicadas entre opciones).
- Que el japonés se corte o se desborde en un celular de 360px.
- Animaciones que traben en Android de gama media (objetivo 60fps; solo transform/opacity).
- Perder el progreso que el usuario ya tiene de verbos.

## Constraints

- Mantener Next.js 16 + React 19 + Tailwind 4 + Capacitor 7 + `output: "export"`.
- Scripts de APK existentes (`npm run deploy`, `install:apk`) siguen funcionando.
- Archivos de 200-400 líneas, máx 800. Organizado por feature.
- Lógica pura (mazos, barajar, filtros, progreso) separada de la UI y testeada con Vitest.
- Fuente japonesa: Noto Sans JP (o M PLUS Rounded 1c para look kawaii) vía `next/font`, auto-hosteada.

## Approaches

| | Qué es | Trade-off | Decisión |
|---|---|---|---|
| A | Rehacer UI y lógica de estudio sobre el stack actual; reusar catálogos, generadores, SRS, Capacitor | Conserva lo que funciona; todo el esfuerzo va a UX | **Elegido** |
| B | Reescribir en Expo/React Native | Dos apps, tira el pipeline APK y catálogos; ganancia nativa irrelevante para tarjetas | Rechazado ahora; se reconsidera como proyecto aparte tras ver A terminada |
| C | Parchar bugs + motion en el archivo actual | Rápido pero deja el monolito de 949 líneas | Absorbido por A (los bugs se arreglan dentro de A) |

## Estructura propuesta (el builder puede ajustarla)

```
src/
  features/
    study-core/        # lógica pura compartida
      deck.ts          # construir mazo aleatorio, sin repetir por ronda
      progress.ts      # estado known/unknown/streak por ítem, migración v1→v2
      exam.ts          # filtrar por estado, armar ronda, registrar respuesta
      shuffle.ts
      *.test.ts
    sections/          # adaptadores por sección → StudyItem / ExamQuestion
      verbs.ts adjectives.ts kanji.ts
    ui/                # componentes visuales
      SkyBackground.tsx SwipeCard.tsx CardStack.tsx ChoiceGrid.tsx
      ProgressBar.tsx ResultScreen.tsx FitText.tsx Confetti.ts
    screens/
      Home.tsx ClassifyScreen.tsx ExamScreen.tsx MarksScreen.tsx
  (catálogos existentes se quedan donde están)
```

## Ejecución (cómo se construye)

Agentes en paralelo, cada uno con su tarea y sus tests; luego un loop
revisar → arreglar → verificar hasta que pase la definición de "terminado":

1. **Auditor de datos**: revisa los 3 catálogos (formas verbales, significados duplicados,
   lecturas de kanji) y escribe tests que fallen si hay error.
2. **Lógica**: `study-core` + adaptadores, TDD.
3. **UI/motion**: design tokens, componentes, pantallas.
4. **QA**: Playwright en viewport 360×800 y 412×915, capturas, revisa cortes/desbordes y flujos.

## Definición de terminado

- `npm test`, `npm run lint`, `npm run build` en verde.
- Tests nuevos: aleatoriedad (dos mazos seguidos ≠ mismo orden), sin repetición por ronda,
  filtros correctos, migración de progreso, opciones de examen sin duplicados.
- Playwright: clasificar 5 ítems en cada sección, examen de cada filtro, resultados; capturas
  sin texto cortado.
- APK debug generado con `npm run deploy` (instalación en el celular la hace el usuario).

## Reglas de estudio (cerradas tras builder check)

- **Repaso = dentro de la sesión**, no por días. Una pregunta fallada se re-encola 3-5
  posiciones más adelante en la misma ronda. No hay quinta pantalla. `scheduler.ts` (por días)
  queda fuera de este rediseño.
- **Progreso de verbos = por verbo**, no por verbo+forma. Fallar cualquier forma de 食べる baja
  食べる a "No me lo sé"; la racha de 3 cuenta cualquier forma. Mantiene la migración 1:1 desde `verb-knowledge`.
- **Ronda de examen = 20 preguntas** por defecto (selector 10 / 20 / Todas). Sin repetir
  ítem+forma dentro de la ronda. Termina en pantalla de resultados. Una ronda a medias NO se
  guarda al cerrar la app; el progreso por ítem sí se guarda al instante.
- **Mazo de Clasificar** = primero los no clasificados (aleatorio), luego el resto (aleatorio).
  Al terminar: pantalla "¡Clasificaste todo!" con botón "Barajar otra vez".
- **Modo inverso** (español → japonés) en adjetivos/kanji: mezcla aleatoria ~50/50 dentro del
  mismo examen; cuenta para la misma racha. Distractores deduplicados por significado y por
  texto japonés (nunca dos opciones válidas).

## Decisiones tomadas por mí (revisar)

- Swipe derecha = "Me lo sé" (convención Tinder).
- Fallar en examen degrada a "No me lo sé"; 3 aciertos seguidos lo sube.
- Fuente: M PLUS Rounded 1c (más kawaii que Noto Sans JP).
- Se elimina `ReviewPrototype.tsx` (no se usa en ninguna ruta).
- Romaji visible solo en pista para adjetivos/kanji; siempre en verbos (como hoy).
