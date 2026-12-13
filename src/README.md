# Código fuente

Cliente **React + Vite + Capacitor + Tailwind CSS + daisyUI** en este repositorio. Punto de entrada: `main.tsx`. Comandos (`pnpm run dev`, build, tests): [docs/COMMANDS.md](../docs/COMMANDS.md). Mapa de capas: [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md). Tema visual: [docs/STYLE.md](../docs/STYLE.md).

| Carpeta | Capa |
| --- | --- |
| `presentation/` | UI React, estilos Tailwind/daisyUI; tema en `presentation/theme/`; flujo de escaneo en `presentation/scan/` |
| `application/` | Casos de uso |
| `domain/` | Reglas y entidades; `domain/cima/`, `domain/scan/`, etc. |
| `infrastructure/` | SQLite, cliente CIMA-AEMPS, recordatorios, adaptador de imagen del envase |
| `shared/` | Utilidades sin negocio |
| `platform/` | Envoltorios Capacitor; cámara y plugin `MedicineBoxRecognizer` en `platform/scan/` |

Composición en `app-bootstrap.ts`. Proyecto nativo Android en `android/` (plugin ML Kit en `android/app/src/main/java/plus/pauta/app/`). Tras cambios web: `pnpm run build` y `pnpm run cap:sync`.