# Código fuente

Cliente **Ionic React + Capacitor + Vite** (scaffold pendiente). El mapa de capas está en [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

| Carpeta | Capa |
| --- | --- |
| `presentation/` | UI Ionic, navegación, formularios |
| `application/` | Casos de uso |
| `domain/` | Reglas y entidades |
| `infrastructure/` | SQLite, notificaciones, CIMA |
| `shared/` | Utilidades sin negocio |
| `platform/` | Envoltorios Capacitor si aplica |

Tras el scaffold, el proyecto nativo Android vivirá en `android/` en la raíz del repositorio.