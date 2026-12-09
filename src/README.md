# Código fuente

Cliente **React + Vite + Capacitor + Tailwind CSS + daisyUI** en este repositorio. Punto de entrada: `main.tsx`. Mapa de capas: [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

| Carpeta | Capa |
| --- | --- |
| `presentation/` | UI React, estilos Tailwind/daisyUI; tema en `presentation/theme/` |
| `application/` | Casos de uso |
| `domain/` | Reglas y entidades |
| `infrastructure/` | SQLite, notificaciones, CIMA |
| `shared/` | Utilidades sin negocio |
| `platform/` | Envoltorios Capacitor |

Proyecto nativo Android en `android/` tras `pnpm exec cap add android`.