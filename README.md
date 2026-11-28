# 🚀 API Explorer (Lab APIs)

Explorador visual de APIs públicas. Pega la URL de cualquier API que devuelva JSON y la app la muestra como **tarjetas, imágenes, listas y datos relacionados**, en vez de un bloque de texto. Puedes navegar entre recursos enlazados y guardar tus APIs favoritas para volver a ellas.

![Vista de detalle: registro único de PokeAPI](docs/captura-detalle.png)

---

## ✨ Características

- **Vista visual automática.** Detecta la forma de la respuesta (lista, registro único, valor simple) y elige cómo pintarla, sin configuración por API.
- **Vista JSON Raw** para ver la respuesta original cuando la necesites.
- **Títulos, imágenes e identificadores reales.** Cada tarjeta elige su título, su imagen principal y su `id` a partir de los propios datos.
- **Navegación entre recursos.** Los enlaces que apuntan a otra API (`origin`, `location`, `episode`...) se abren dentro de la app con «Explorar →»; los que son páginas web se abren en una pestaña nueva.
- **Campos visibles a tu medida.** Elige qué campos mostrar en las tarjetas o vuelve a la selección automática.
- **Paginación** (Anterior / Siguiente) cuando la API la incluye.
- **Mis APIs.** Guarda una API con un clic desde el probador; se muestran en la pantalla de inicio, donde puedes renombrarlas o quitarlas.
- **Ejemplos listos para probar** (PokeAPI, Rick and Morty, tvmaze, JSONPlaceholder, Fakestore y GitHub).

## 🧠 Cómo funciona

La vista visual **no usa ninguna librería de análisis ni IA**: es lógica propia basada en reglas (`src/services/analyzer.ts`).

1. **Forma de la respuesta.** Distingue listas (incluso envueltas en `results`, `data`, `items`...), registros únicos y valores simples.
2. **Clasificación de cada campo.** Cada valor se clasifica (texto largo, número, fecha, correo, URL, imagen, referencia `{ name, url }`, lista, objeto...) y se pinta con el componente adecuado.
3. **Título, imagen e id.** Se eligen por nombres de clave habituales (`name`, `title`, `image`...) y por la forma del valor.
4. **Orden estable.** En una lista, los campos se ordenan igual en todas las tarjetas: decide la estadística de toda la lista, no el valor de cada elemento.
5. **Desenvolver elementos.** Si cada elemento es un envoltorio como `{ score, show }`, se abre el objeto rico de dentro.

Al ser heurística, puede equivocarse con estructuras muy atípicas; la vista **JSON Raw** siempre muestra los datos completos.

## 🛠️ Tecnologías

- [Next.js](https://nextjs.org/) (App Router) y [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)

## ⚙️ Puesta en marcha

Requisitos: [Node.js](https://nodejs.org/) y npm.

```bash
# 1. Clona el repositorio
git clone https://github.com/JonathanValle12/api-explorer.git
cd api-explorer

# 2. Instala las dependencias
npm install

# 3. Arranca el servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en el navegador.

Para generar la versión de producción:

```bash
npm run build
npm start
```

## 📖 Uso

1. En **Inicio**, escribe una URL (por ejemplo `https://pokeapi.co/api/v2/pokemon/pikachu`) y pulsa **Probar API →**.
2. Alterna entre **Vista Visual (Auto)** y **JSON Raw**.
3. Pulsa **☆ Guardar** para añadirla a **Mis APIs**.
4. Usa **Explorar →** en una tarjeta o en un enlace para abrir ese recurso, y **← Volver** para regresar.

Las APIs guardadas se almacenan en el **`localStorage` de tu navegador**: no hay cuenta ni base de datos, y no se sincronizan entre dispositivos.

## 📁 Estructura del proyecto

```text
src/
├── app/
│   ├── page.tsx                    # Inicio: buscador, Mis APIs y ejemplos
│   ├── layout.tsx                  # Estructura común (cabecera y contenido)
│   ├── apis/custom/page.tsx        # Probador: carga la URL y muestra el resultado
│   ├── api/fetch-external/route.ts # Proxy del servidor para consultar la API
│   └── components/ui/              # Componentes de interfaz (tarjetas, detalle, botones...)
├── hooks/
│   └── useSavedApis.ts             # Acceso a las APIs guardadas desde React
└── services/
    ├── analyzer.ts                 # Lógica que interpreta el JSON
    ├── savedApis.ts                # Modelo y utilidades de «Mis APIs»
    ├── savedStore.ts               # Almacenamiento en localStorage
    └── api.ts                      # Llamada al proxy desde el cliente
```

## 🔌 El proxy (`/api/fetch-external`)

Muchas APIs bloquean las peticiones hechas directamente desde el navegador (CORS). Por eso la app las consulta **a través de su propio servidor**: el cliente llama a `/api/fetch-external?url=...` y el servidor hace la petición y devuelve el JSON. Solo admite peticiones `GET`.

## ⚠️ Notas y limitaciones

- **Uso previsto: local o de pruebas.** El proxy acepta cualquier URL. Si la app se despliega públicamente, conviene restringir los destinos permitidos (por ejemplo, bloqueando direcciones internas y de red privada) para evitar usos indebidos del servidor.
- **Solo APIs que devuelvan JSON y no exijan autenticación.** No hay soporte, por ahora, para cabeceras ni claves de API.
- **Algunas APIs necesitan datos extra para mostrar imágenes** (por ejemplo, las que dan un `image_id` y requieren construir la URL con una plantilla). En esos casos la imagen no aparece.
- **La interpretación del JSON es heurística**, así que puede no ser perfecta con estructuras poco habituales.

## 🗺️ Ideas para el futuro

- Editor de parámetros y cabeceras de la petición.
- Exportar e importar las APIs guardadas.
- Restringir los destinos del proxy.
- Más idiomas y etiquetas de campos traducidas.

## 📄 Licencia

Sin licencia definida por ahora. Si quieres que otras personas puedan reutilizar el código, añade un archivo `LICENSE` (por ejemplo, MIT).