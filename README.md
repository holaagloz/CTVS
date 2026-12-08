# CTVS · Formación comercial digital · Gloz Studio

Sitio estático para la capacitación de CTVS. La página principal es la **Clase 1**: la profesora la usa como guía al compartir pantalla y los estudiantes la siguen desde su celular o computadora.

- En línea: https://holaagloz.github.io/CTVS/
- Propuesta original (base del diseño): https://holaagloz.github.io/CTVS/propuesta/

## Estructura

```
index.html              Clase 1 (lo que se publica en la raíz)
css/estilos.css         Estilos de la clase (tokens de la marca Gloz en :root)
js/main.js              Interacciones de la clase, sin librerías
img/                    Favicon, ícono para iPhone e imagen para compartir (los usan las dos páginas)
propuesta/              Propuesta aprobada por el cliente, congelada con su propio CSS y JS
clase-01/               Material fuente de la clase (PDF). No se sube al repositorio.
```

## Cómo está armada la Clase 1

Sigue el orden del PDF: portada, recorrido y cronograma, secciones 1 a 11, cierre y recursos. El texto del PDF está completo. Solo cambió el formato: algunas tablas pasaron a tarjetas o calculadoras, y cada tabla original sigue disponible en "Ver la tabla".

Lo interactivo (todo funciona también sin JavaScript, con el contenido completo y sin los controles):

| Pieza | Dónde | Qué hace |
|---|---|---|
| Barra fija | Arriba, al bajar de la portada | Muestra la sección actual, el progreso de lectura, el índice y el cronómetro si está corriendo |
| Cronómetro | Cronograma | La profesora lo inicia y la página marca el bloque en curso y el tiempo que le queda. Sobrevive a recargar la página |
| Alcance | Sección 1 | Alterna entre "Publicación" (solo quienes ya nos siguen) y "Publicidad paga" (alcance ampliado) |
| Etapas | Sección 1 | "Recorrer etapas" resalta una etapa a la vez, para explicar paso a paso |
| Escenarios | Sección 2 | Pestañas para los tres escenarios, con números animados y una comparación de barras |
| Simulador | Sección 3 | 7 o 14 días: inversión, rango de conversaciones y costo por conversación. Un deslizador prueba valores de 10 a 15 por día |
| Calculadora | Sección 4 | 5%, 10% o 15% sobre 90 conversaciones, con 90 burbujas que se llenan |
| Juego | Sección 6 | Oculta el nombre de cada herramienta de Meta; se adivina por la analogía y se toca para ver la respuesta |
| Pasos marcables | Secciones 7, 8 y 9 | Cada estudiante marca los pasos que va siguiendo |
| Checklist | Sección 11 | Listo o Pendiente por punto, contador de avance, "Copiar mis pendientes" y "Borrar mis respuestas" |
| En pantalla | Secciones 3, 6, 7, 8, 9 y 10 | Bloque oscuro tipo navegador que marca cuándo se comparte pantalla. Si hay URL, es un enlace para seguirla |

Los pasos y el checklist se guardan solo en el navegador de cada persona (`localStorage`, un espacio de guardado del propio navegador). No se envía nada a ningún servidor.

## Dirección de arte (heredada de la propuesta)

- Colores: azul Gloz `#024AA9` (acciones y marcos), tinta `#172547` (texto, bloques "En pantalla"), fondo `#EDF2F1`, azul suave `#DCE6F6`.
- Colores nuevos de la clase: rojo de cuidado `#A3261B` sobre `#FBECEB` (avisos), ámbar `#8A5300` sobre `#FDF3E1` (Pendiente) y rojo vivo `#FF6B5E`, solo para el punto que late en "En pantalla". Todos pasan contraste AA sobre su fondo.
- Letras: Montserrat (texto y titulares en mayúsculas, fina + gruesa) y Yeseva One (números, analogías y frases para recordar), de Google Fonts.
- Firma visual: la ruta de tarjetas inclinadas con flechas dibujadas de la portada de la propuesta, ahora con las tres partes de la clase.
- Movimiento: entrada de la portada, flechas que se dibujan, subrayados, barras que crecen y fichas que aparecen. Con "Reducir movimiento" no se anima nada.

## Editar

- Textos: directamente en `index.html`. Cada sección está entre comentarios `<!-- ========== N. NOMBRE ========== -->`.
- Horarios del cronograma: cada fila de la agenda tiene `data-min` (minuto de inicio) y `data-dur` (duración). Si cambian, ajusta también los `--m` de la barra proporcional que está justo arriba.
- Números del simulador: `js/main.js`, constante `DIARIO` (₡3.300). Calculadora: constante `CONV` (90).
- Colores y espacios: variables al inicio de `css/estilos.css`.
- Si cambias CSS o JS, sube el número `?v=` de su enlace en `index.html` (hoy `?v=2`). Así el navegador no muestra la versión vieja que guardó.

## Publicación

GitHub Pages publica desde la rama `main`, carpeta raíz. Cada `push` a `main` actualiza el sitio en uno o dos minutos. La página tiene `noindex` para que no aparezca en buscadores, pero cualquiera con el enlace puede verla.

## Por validar

Decisiones que tomé y conviene confirmar:

1. **La raíz ahora es la Clase 1.** Quien tenga el enlace viejo de la propuesta verá la clase; la propuesta quedó en `/propuesta/`.
2. **"Plan de estudio CTVS"** venía sin enlace en el PDF: apunta a la propuesta (`/propuesta/`), que contiene el plan de las 8 clases.
3. **Publicidad frente a asesor en las etapas:** marqué las etapas 1 a 3 como "lo que hace la publicidad" y 4 a 6 como "lo que hace el asesor". Lo deduje del texto "¿Qué hace la publicidad y qué hace el asesor?".
4. **Etiquetas de las verificaciones** (Activarla / Solo si Meta la pide / Solo si se requiere / No es requisito): son un resumen de la columna "Qué corresponde hacer".
5. **Deslizador de 10 a 15 conversaciones por día** en el simulador: no estaba pedido; es matemática simple sobre el mismo rango del caso.
6. **Notas internas del PDF que no se muestran:** "Simulador interactivo sugerido" y "Calculadora interactiva sugerida" eran indicaciones para la web y se convirtieron en las calculadoras.
7. **Correcciones mínimas del PDF:** quité puntos dobles ("concreto..", "resultados..", "individual. antes") y agregué una coma en "por día, pero".
8. **Enlaces oficiales de Meta:** copiados tal cual del PDF y unidos donde el PDF los partía en dos líneas. No pude abrirlos para comprobar que carguen; conviene probarlos antes de la clase. El de Ads Manager está en la versión en inglés (`en-gb`), como en el PDF.
9. **Mención a Liberty** en "Uso de la marca": se mantiene como está en el PDF.

## Pendientes

- Probar los enlaces de Meta (punto 8).
- Probar "Copiar mis pendientes" en un celular real. En la página publicada (https) debería copiar directo; si el navegador no lo permite, muestra el texto seleccionado para copiarlo a mano.

---

© 2026 Gloz Studio · [studiogloz.com](https://www.studiogloz.com/)
