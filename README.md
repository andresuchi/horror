# Horror

Juego de terror 3D cooperativo online para 1 a 4 jugadores. Se juega en el navegador, sin instalar nada.

**Jugar: https://andresuchi.github.io/horror/**

Primero eliges chico o chica y te vistes en el armario: ropa, pelo, gorros y gafas, todo en el color que quieras. Tus amigos te ven así durante la partida, y tú ves tus manos y tus mangas.

Es una noche tranquila en casa: das de comer al gato y lo acaricias, te pones el pijama. Escribes lo que harás mañana. Entonces llaman a la puerta, y despiertas en un hospital abandonado.

1. **La casa** (unos 3 minutos, sin sustos): lee la nota, da de comer a Michi, acarícialo, lávate los dientes, ponte el pijama y escribe la hoja. Acariciar a Michi, los dientes, el pijama y la hoja los hace cada jugador por su cuenta: se sigue cuando han acabado todos.
2. **Planta baja:** coge la linterna, resuelve los paneles para conseguir llaves, reúne los cinco fusibles y baja las tres palancas. Vuelve la corriente al ascensor.
3. **Planta 2:** encuentra la tarjeta de la enfermera, monta la muñeca de Clara, acuéstala en su cuna y para las cajas de música.
4. **Sótano:** abre las válvulas, prepara un sedante y quema las fotos en el incinerador.
5. **La salida:** vuelve a subir y corre. El código está en cinco pósteres: planta baja, alcantarillas, planta 2 y sótano.

Hay dos horas para escapar. Al terminar cada planta ganas una vida extra. Si juegas solo, la partida se guarda y puedes continuarla otro día.

Los puzles, las llaves y los objetos cambian de sitio en cada partida. Si sales, empieza la noche siguiente, más difícil. No hay última noche.

La criatura ve mal, pero oye cada paso. No se la puede matar. Si te agarra, pulsa **E** 10 veces en 5 segundos para soltarte: se queda aturdida 3 segundos. Si no llegas, te mata. A veces está justo detrás de la puerta que abres. En los pasillos hay **rejas**: ciérralas con **E** para frenarla. Da la vuelta si puede, o las golpea hasta romperlas.

Para ir directos al hospital, quien crea la partida puede marcar *Empezar en el hospital, sin la casa* en los ajustes.

**Aviso:** sustos fuertes, luces parpadeantes y sangre. No apto para personas con epilepsia fotosensible.

## Publicarlo en GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube todo el contenido de esta carpeta (*Add file → Upload files*).
3. Ve a *Settings → Pages*, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`, y guarda.
4. En un par de minutos estará en `https://TU-USUARIO.github.io/TU-REPO/`.

`index.html` lleva el juego dentro y `personas.js` los personajes con su ropa. Tienen que estar en la misma carpeta. También se abre con doble clic.

## Jugar online

- **Cada cosa es de quien la coge:** si un amigo coge la llave, la usa él. Mirándole de cerca, mantén **E** para darle lo que llevas. Si se va o muere, puede usarla cualquiera.
- No hay mapa ni pistas: en pantalla sale qué hay que hacer, pero el sitio lo buscáis vosotros.
- **Partida rápida:** te mete en una sala pública o abre una si no hay nadie.
- **Crear sala privada:** pulsa *Copiar invitación* y pasa el enlace.
- Se puede entrar con la partida empezada. Las tareas, las llaves y el código son de todo el equipo.
- **Voz:** pulsa **V** en la partida para encender o apagar el micro. Suena según la distancia, y la criatura también la oye. Necesita `https`, así que funciona en GitHub Pages.

El anfitrión simula la partida: si se va, la partida termina.

## Gráficos

En *Ajustes → Gráficos* hay seis niveles. En los dos últimos cada fotograma se dibuja movido una fracción de punto y se suma a los anteriores:

- **Hiper 10K:** hasta 32 muestras por punto. En una pantalla de 1920 puntos de ancho equivale a dibujar unos 10.800.
- **Ultra 120K HD:** hasta 4.096 muestras por punto cuando te quedas quieto. Equivale a dibujar 122.880 puntos de ancho.

La pantalla sigue enseñando los puntos que tiene: ninguna muestra 120K. Lo que se gana es nitidez, bordes limpios y sombras suaves. Si la gráfica no llega, el juego baja solo la resolución interna.

## Controles

| Tecla | Acción |
|---|---|
| WASD | Moverse |
| Mayús | Correr (hace ruido) |
| C / Ctrl | Agacharse (silencio) |
| F | Linterna |
| E / clic | Coger, abrir y usar. Mantener para acciones largas |
| Ratón, de la cabeza a la cola | Acariciar a Michi (E para dejarlo) |
| T | Escribir a los demás |
| V | Hablar: enciende y apaga el micro |
| E / clic derecho | Dejar un panel |
| Intro, o clic en el fondo del menú | Pantalla completa |
| Esc | Pausa |

En el móvil: mitad izquierda para moverse, mitad derecha para mirar, y botones en pantalla.

## Cambiar el código

```
npm install
npm run build
```

El código está en `src/` y `build.mjs` lo junta todo en `index.html`. Hecho con [Three.js](https://threejs.org) y [PeerJS](https://peerjs.com). La casa, el hospital, la criatura, las texturas y el sonido se generan por código.

Los cuerpos, el pelo y parte de la ropa de `personas.js` salen de [MakeHuman](http://www.makehumancommunity.org), con licencia CC0. Están adaptados para el juego: huesos, tejidos, estampados y prendas nuevas.
