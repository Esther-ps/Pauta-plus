# Código fuente

Cliente **React + Vite + Capacitor + Tailwind CSS + daisyUI** (scaffold pendiente). Mapa de capas: [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

| Carpeta | Capa |
| --- | --- |
| `presentation/` | UI React, estilos Tailwind/daisyUI |
| `application/` | Casos de uso |
| `domain/` | Reglas y entidades |
| `infrastructure/` | SQLite, notificaciones, CIMA |
| `shared/` | Utilidades sin negocio |
| `platform/` | Envoltorios Capacitor |

Proyecto nativo Android en `android/` tras `npx cap add android`.