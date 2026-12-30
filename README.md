# Poro a Poro

Juego de limpieza facial para móvil. Funciona en el navegador, sin instalar nada y sin dependencias.

![Icono de Poro a Poro](icons/icon-192.png)

## Cómo se juega

| Utensilio | Para qué sirve | Gesto |
|---|---|---|
| Espuma | Cubrir la suciedad | Frotar |
| Agua | Aclarar espuma y suciedad | Frotar |
| Vapor | Abrir los poros con puntos negros | Mantener cerca |
| Extractor | Sacar puntos negros | Mantener y tirar despacio |
| Bastones | Quitar espinillas | Mantener y soltar en la zona verde |
| Pinzas | Arrancar pelillos | Tocar y tirar |
| Rodillo | Calmar rojeces | Frotar |
| Mascarilla | Acabado final | Extender, dejar secar y tirar hacia arriba |

Si aprietas demasiado o tiras muy rápido, baja la calma del cliente, y de ella dependen las estrellas.
Encadenar aciertos multiplica los puntos. Los dos primeros clientes son guiados: indican qué utensilio usar y dónde. A partir del tercero se juega sin ayuda.
Hay seis clientes y un modo sorpresa sin fin que se va complicando.

## Probarlo en local

```sh
python3 -m http.server 8000
```

Abre `http://localhost:8000`.

## Publicarlo con GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch → main / (root)**.
Desde el móvil, «Añadir a pantalla de inicio» lo instala como app y permite jugar sin conexión.

## Estructura

- `js/art.js`: personajes, cara, imperfecciones y utensilios, dibujados con canvas
- `js/game.js`: reglas, cámara, controles y pantallas
- `js/audio.js`: sonido y música sintetizados con WebAudio
- `css/style.css`: interfaz

Para añadir un cliente, agrega una entrada a `PEOPLE` en `js/art.js`.
