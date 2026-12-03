# Presentación interactiva – Grupo 17 (versión simple)

> Esta es la **versión simplificada**: 3 niveles (Turbidez, pH, Cloro residual), 27 variables y 3 bucles. La versión anterior (4 niveles, 42 variables) sigue en la carpeta `Proyecto Final\presentacion`.

## Link público (para cualquier persona)
> El link muestra esta **versión simple**. La versión anterior queda guardada en el historial del repositorio.

**https://fabri-404.github.io/dinamica-ph-grupo17/**
Se abre en computadora, tablet o celular, sin instalar nada. Está publicada en GitHub Pages (repositorio `Fabri-404/dinamica-ph-grupo17`).
Para actualizarla después de editar: copiar los archivos al repositorio y hacer `git push`.

## En celular o tablet
- **Desliza el dedo** a la izquierda para avanzar y a la derecha para retroceder, o usa los botones de abajo.
- El botón **Teleprompter** hace lo mismo que la tecla P. En el celular se abre a pantalla completa; para volver, toca **Ver diapositiva**.
- Gira el celular a horizontal para ver las diapositivas más grandes.

## Cómo abrirla
Doble clic en **`index.html`**. Si se lo pasas a alguien como archivo, hay que enviarle la **carpeta completa** (con `css`, `js` e `img`) comprimida en .zip; solo el `index.html` no funciona. Mejor pásale el link público. Ábrela con **Chrome o Edge**. Funciona sin internet; con internet carga además las tipografías bonitas.

## Teclas
| Tecla | Qué hace |
|---|---|
| **→**, Espacio, Av Pág | Siguiente paso o diapositiva (también sirve el control remoto de diapositivas) |
| **←**, Re Pág | Anterior |
| **P** | **Teleprompter** en una ventana nueva |
| **N** | Notas abajo, en la misma pantalla (por si no hay segunda pantalla) |
| **T** / **R** | Iniciar o pausar el cronómetro / reiniciarlo (arranca solo al pasar la portada) |
| **O** | Lista de diapositivas para saltar a cualquiera |
| **F** | Pantalla completa |
| **?** | Ayuda |

Los botones (Seco/Lluvia, B1–B3, E1–E4…) y los deslizadores del simulador se usan con el **mouse** o tocando la pantalla. Abajo hay una barra de botones (anterior, siguiente, Teleprompter, lista, pantalla completa, ayuda) que se oculta sola si no mueves el mouse.

## Teleprompter (tecla P)
- Muestra **quién habla** (con su color), **qué decir**, el **siguiente** tema y un aviso **⚠ CAMBIO DE EXPOSITOR** cuando le toca al siguiente compañero.
- **Cronómetros:**
  - **Total**: el tiempo de toda la exposición, sobre 10:00.
  - **Esta diapositiva**: el tiempo de la diapositiva actual, sobre su tiempo asignado.
  - **Bloque del integrante**: el tiempo de quien está hablando, sobre sus 2:30.
  - **Ritmo**: si van a tiempo, tarde o antes de lo planeado.
  - Si un tiempo se pasa, se pone **naranja**.
- **Marcas amarillas CLIC →:** indican cuándo presionar →. El texto que toca decir se resalta y lo ya dicho se apaga.
- **Teclas dentro del teleprompter:**
  - → y ← mueven la presentación.
  - **+** y **−** cambian el tamaño de la letra.
  - **L** muestra el plan completo con los tiempos.
- **Si el navegador bloquea la ventana:** permite las ventanas emergentes para este archivo (ícono en la barra de direcciones) y vuelve a presionar P.

**Con proyector**:
1. Configura Windows en *Extender* pantallas (Win+P → Extender).
2. Lleva la presentación al proyector y ponla en pantalla completa con **F**.
3. Abre el teleprompter con **P** y déjalo en la laptop.

## Reparto del tiempo (10:00, como pide el formato)
| Parte | Tiempo | Quién |
|---|---|---|
| Marco referencial (portada, índice, problema, objetivos) | 1:00 | 1. Benjamin |
| Marco teórico (mapa conceptual) | 0:30 | 1. Benjamin |
| Marco aplicativo (8 min) | 8:00 | Benjamin (descripción), 2. Fabricio, 3. David y 4. Fabian |
| Conclusiones y recomendaciones | 0:30 | 4. Fabian |

Cada integrante tiene **2:30**. El orden se sorteó al azar: **1. Benjamin · 2. Fabricio · 3. David · 4. Fabian**. El detalle por diapositiva está en `../GUION_EXPOSICION.md`.

## Cómo editar
- **Nombres de los integrantes:** `js/app.js`, línea `const INTEGRANTES = [...]`. Cambian en toda la presentación y en el teleprompter.
- **Texto de una diapositiva:** `index.html`, dentro de su `<section>`.
- **Lo que dice cada uno (teleprompter):** `index.html`, el bloque `<aside class="notes">` de cada diapositiva. Escribe `(CLIC)` donde haya que presionar →.
- **Quién expone y cuánto dura:** atributos `data-who="1..4"` y `data-time="segundos"` del `<section>`.
- **Colores:** `css/estilos.css`, al inicio.
- **Modelo del simulador:** `js/modelo.js`. Es una copia exacta del `.mdl` simple de Vensim (`../Modelo_Potabilizacion_pH_Forrester.mdl`) y da los mismos resultados. **Ojo:** los números del informe (.docx) son del modelo anterior de 4 niveles.
