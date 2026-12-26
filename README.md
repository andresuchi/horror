# Horror

Juego de terror 3D cooperativo online para 1 a 4 jugadores. Se juega en el navegador, sin instalar nada.

**Jugar: https://andresuchi.github.io/horror/**

Es una noche tranquila en casa: das de comer al gato, preparas la cena, riegas las plantas. Escribes lo que harás mañana. Entonces llaman a la puerta, y despiertas en un hospital abandonado.

1. Haz las tareas de la casa (dos plantas, sin sustos).
2. En el hospital, coge la linterna del mostrador.
3. Resuelve los paneles: cada uno da la llave de una habitación cerrada.
4. Consigue los cinco fusibles. Cuatro están en habitaciones con llave y uno en las alcantarillas.
5. Activa las tres palancas: roja (generador), verde (alcantarillas) y naranja (morgue).
6. Se abre la puerta que tenías detrás al despertar. El código de la salida está en cinco pósteres repartidos por las paredes.

Los puzles, las llaves y los pósteres cambian de sitio en cada partida. Si sales, empieza la noche siguiente, más difícil. No hay última noche.

La criatura ve mal, pero oye cada paso. No se la puede matar. A veces está justo detrás de la puerta que abres.

**Aviso:** sustos fuertes, luces parpadeantes y sangre. No apto para personas con epilepsia fotosensible.

## Publicarlo en GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube todo el contenido de esta carpeta (*Add file → Upload files*).
3. Ve a *Settings → Pages*, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`, y guarda.
4. En un par de minutos estará en `https://TU-USUARIO.github.io/TU-REPO/`.

`index.html` lleva el juego entero dentro: también se abre con doble clic.

## Jugar online

- **Partida rápida:** te mete en una sala pública o abre una si no hay nadie.
- **Crear sala privada:** pulsa *Copiar invitación* y pasa el enlace.
- Se puede entrar con la partida empezada. Las tareas, las llaves y el código son de todo el equipo.
- **Voz:** actívala en *Ajustes y micrófono*. Suena según la distancia, y la criatura también la oye. Necesita `https`, así que funciona en GitHub Pages.

El anfitrión simula la partida: si se va, la partida termina.

## Controles

| Tecla | Acción |
|---|---|
| WASD | Moverse |
| Mayús | Correr (hace ruido) |
| C / Ctrl | Agacharse (silencio) |
| F | Linterna |
| E / clic | Coger, abrir y usar. Mantener para acciones largas |
| M | Mapa: puertas cerradas y paneles |
| T | Chat con los demás |
| E / clic derecho | Dejar un panel |
| Intro, o clic en el fondo del menú | Pantalla completa |
| Esc | Pausa |

En el móvil: mitad izquierda para moverse, mitad derecha para mirar, y botones en pantalla.

## Cambiar el código

```
npm install
npm run build
```

El código está en `src/` y `build.mjs` lo junta todo en `index.html`. Hecho con [Three.js](https://threejs.org) y [PeerJS](https://peerjs.com). Todo (modelos, texturas y sonido) se genera por código: no hay archivos externos.
