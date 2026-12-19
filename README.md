# 🎬 Overlay Studio Pro

**Estudio visual de overlays, alertas animadas y widgets 100% local (offline-first) para OBS Studio.**

Diseñado con una interfaz compacta estilo estación de trabajo profesional, **Overlay Studio Pro** permite crear, animar y controlar gráficos en tiempo real para transmisiones horizontales (Twitch, YouTube, Kick) y verticales (TikTok Live, Instagram Live, YouTube Shorts) sin depender de servicios en la nube ni suscripciones mensuales.

![Estado del Proyecto](https://shields.io)
![Tauri](https://shields.io)
![Rust](https://shields.io)
![React](https://shields.io)

---

## ✨ Características Principales

* **100% Local y Offline-First:** Todo corre en tu propia PC mediante un servidor web embebido en Rust (`Axum` + `WebSockets`) y almacenamiento local en `SQLite`. Cero latencia, cero cuentas externas.
* **Galería de Plantillas de Escenas (16:9 y 9:16):** Crea escenas completas y 100% editables con un clic (*Iniciando Stream, Jugando / Gameplay, Charlando, Pausa / BRB y Fin de Stream*) optimizadas tanto para formato horizontal como vertical.
* **Interfaz Estilo Estudio Profesional:** Espacio de trabajo oscuro y compacto con paneles acoplables, gestor de capas (`z-index`, bloqueo, visibilidad), guías magnéticas (*snapping*), deshacer/rehacer (`Ctrl+Z` / `Ctrl+Y`) y atajos de teclado.
* **Multi-Formato Instantáneo:** Presets listos para **Horizontal HD (1920×1080)**, **Vertical (1080×1920)**, **Cuadrado (1080×1080)** o resoluciones personalizadas.
* **Colección de Efectos CSS Combinables:** Taller de edición CSS en vivo con selector de color inline (estilo VS Code) y compilador aislado sin colisiones de `@keyframes`. Permite aplicar múltiples efectos simultáneos a una misma capa.
* **Secuenciador de Animaciones (GSAP):** Ventana flotante con línea de tiempo, cabezal arrastrable (*scrubber*) y *keyframes* a 60 FPS para `x`, `y`, `scale`, `rotation` y `opacity`.
* **Buscador de Iconos Offline:** Miles de iconos vectoriales (Gaming, Marcas, UI y Emojis) integrados localmente sin necesidad de conexión a internet.
* **Widgets Dinámicos Transparentes:** Barra de meta (*Goal Bar*), reloj y fecha en vivo, cuenta regresiva y cinta de noticias desplazable (*Ticker*) editables en tiempo real.
* **Estudio de Alertas + Modo "En Directo" (Stream Deck):** Cola de reproducción FIFO en Rust para evitar solapamientos, botonera rápida para sonidos/alertas y API local (`POST /api/trigger-alert`) para conectar con **Streamer.bot**, **SAMMI** o **Mix It Up**.
* **Paquetes Portables (`.ovl`):** Exporta e importa proyectos completos (escenas, efectos, alertas y archivos multimedia) en un único archivo `.ovl`.
* **Bandeja del Sistema (`TrayIcon`):** Minimiza la interfaz junto al reloj manteniendo el servidor de OBS activo en segundo plano durante tus directos.

---

## 🎨 Plantillas de Escenas Incluidas

El estudio incluye **10 plantillas nativas** construidas con capas editables, widgets en vivo y efectos CSS (sin depender de imágenes estáticas externas):

| Escena | Horizontal `1920×1080` *(Twitch / YouTube / Kick)* | Vertical `1080×1920` *(TikTok / Instagram Live)* |
| :--- | :--- | :--- |
| **Iniciando Stream** | Cuenta regresiva centrada, icono animado y barra ticker de redes. | Diseño vertical apilado con temporizador y redes sociales. |
| **Jugando / Gameplay** | HUD limpio con marco de webcam compacta, barra de meta y redes. | Vista dual cámara superior + gameplay inferior con barra de meta. |
| **Charlando** | Cámara principal amplia + panel lateral con efecto cristal y reloj. | Pantalla completa con zona segura inferior para no tapar UI móvil. |
| **Pausa / BRB** | Pantalla minimalista centrada con animación de pulso y ticker. | Tarjeta central con efecto cristal esmerilado y cuenta regresiva. |
| **Fin del Stream** | Pantalla de despedida con iconos sociales alineados. | Cierre vertical limpio con recordatorio de seguimiento. |

---

## 🛠️ Stack Tecnológico

* **Core & Escritorio:** [Tauri v2](https://tauri.app) (Rust)
* **Servidor Local & Tiempo Real:** [Axum](https://github.com) + Tokio + WebSockets (`ws://localhost:3456/ws`)
* **Base de Datos:** SQLite local
* **Frontend:** React, TypeScript, Tailwind CSS, Zustand
* **Manipulación & Animación:** `react-moveable`, `react-rnd`, GSAP, CodeMirror 6, Iconify (colecciones locales)

---

## 🚀 Cómo Conectarlo con OBS Studio

1. Abre **Overlay Studio Pro** y selecciona tu escena (o crea una desde **+ Plantilla**).
2. Haz clic en el botón **"Copiar URL OBS"** en la barra superior (copiará `http://localhost:3456/overlay/{scene_id}`).
3. En **OBS Studio**, añade una nueva fuente de tipo **Navegador (Browser Source)**.
4. Pega la URL copiada y ajusta el **Ancho** y **Alto** a la resolución de tu escena (ej. `1920` × `1080` o `1080` × `1920`).
5. ¡Listo! Cualquier cambio que hagas en el editor se reflejará automáticamente en OBS en tiempo real.

---

## 🔌 API Local para Bots Externos (Streamer.bot / SAMMI)

Puedes disparar alertas reales desde cualquier bot local enviando una petición HTTP `POST` (o `GET`) al servidor embebido:

```http
POST http://localhost:3456/api/trigger-alert
Content-Type: application/json

{
  "event_type": "sub",
  "user": "NombreUsuario",
  "months": "6",
  "message": "¡Gracias por el apoyo!"
}
```
*Tipos de evento soportados:* `"follow"`, `"sub"`, `"donation"`, `"raid"`.

---

## 💻 Desarrollo y Compilación desde el Código Fuente

### Requisitos previos
* [Node.js](https://nodejs.org) (v18 o superior)
* [Rust & Cargo](https://rust-lang.org)
* Dependencias del sistema requeridas por [Tauri v2](https://tauri.app)

### Instalación y ejecución en modo desarrollo
```bash
# Clonar el repositorio
git clone https://github.com
cd overlay-studio-pro

# Instalar dependencias del frontend
npm install

# Ejecutar la aplicación en modo desarrollo
npm run tauri dev
```

### Generar el instalador de producción
```bash
npm run tauri build
```
Los instaladores generados (`.exe` / `.msi` en Windows, `.dmg` en macOS, `.deb` / `.AppImage` en Linux) se guardarán en `src-tauri/target/release/bundle/`.

---

## ⌨️ Atajos de Teclado Principales

| Atajo | Acción |
| :--- | :--- |
| `Ctrl / Cmd + Z` | Deshacer acción |
| `Ctrl / Cmd + Y` | Rehacer acción |
| `Ctrl / Cmd + S` | Guardar proyecto |
| `Ctrl / Cmd + D` | Duplicar capa seleccionada |
| `Delete / Backspace` | Eliminar capa seleccionada |
| `Flechas` / `Shift + Flechas` | Mover capa `1px` / `10px` |
| `Espacio + Arrastrar` | Mover vista del lienzo (Pan) |
| `V` / `T` / `I` | Herramienta Selección / Texto / Iconos |

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia **GPL-3.0**. Consulta el archivo `LICENSE` para más detalles.
