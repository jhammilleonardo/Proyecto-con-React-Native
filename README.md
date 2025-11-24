# Quamtum Marketplace

Marketplace digital para Cochabamba, Bolivia con sistema de Verificación de Posesión (VPP).

## 🎯 Características Principales

- **Autenticación:** Sistema completo de registro e inicio de sesión con Supabase Auth
- **Gestión de Productos:** Publicar, editar y buscar productos
- **VPP (Verification of Possession):** Sistema único de verificación para prevenir fraudes
- **Sistema de Reputación:** Reseñas y calificaciones para vendedores
- **Búsqueda Avanzada:** Filtros por categoría, ubicación y precio

## 📱 Stack Tecnológico

- **Frontend:** React Native con Expo
- **Routing:** Expo Router (file-based)
- **UI Library:** React Native Paper
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Lenguaje:** TypeScript (strict mode)

## 🚀 Instalación

1. **Clonar el repositorio:**
```bash
git clone <repository-url>
cd prueba-ing
```

2. **Instalar dependencias:**
```bash
npm install
```

3. **Configurar variables de entorno:**

Crea un archivo `.env.local` en la raíz del proyecto:

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

4. **Configurar Supabase:**

- Crea un proyecto en [Supabase](https://supabase.com)
- Ejecuta el SQL en `supabase/schema.sql` en el SQL Editor
- Configura los Storage Buckets:
  - `product-images` (público)
  - `verification-media` (privado)
  - `avatars` (público)

5. **Iniciar la aplicación:**
```bash
npm start
```

## 📁 Estructura del Proyecto

```
prueba-ing/
├── app/                      # Expo Router screens
│   ├── (auth)/              # Pantallas de autenticación
│   ├── (tabs)/              # Navegación principal
│   ├── product/             # Detalles de producto
│   ├── verification/        # Flujo VPP
│   └── _layout.tsx          # Layout raíz
├── components/              # Componentes reutilizables
├── services/                # Lógica de negocio
│   ├── supabase.ts         # Cliente Supabase
│   ├── products.service.ts # CRUD de productos
│   ├── verification.service.ts # Sistema VPP
│   └── reviews.service.ts  # Sistema de reseñas
├── contexts/               # Estados globales
│   └── AuthContext.tsx    # Autenticación
├── types/                  # Definiciones TypeScript
├── utils/                  # Funciones auxiliares
└── constants/             # Constantes (categorías, etc.)
```

## 🔐 Sistema VPP (Verification of Possession)

El sistema VPP es la característica distintiva de Quamtum. Previene fraudes al verificar que el vendedor posee físicamente el producto.

### Flujo del VPP:

1. **Vendedor crea producto** → Estado: "Sin verificar"
2. **Solicita verificación** → Se genera código único (ej: VPP-L8X9KM2-A7F3)
3. **Vendedor toma foto/video** → Producto + papel con código
4. **Sube evidencia** → Media se almacena en Supabase Storage
5. **Revisión admin** → Aprueba o rechaza
6. **Producto verificado** → Badge verde visible

## 📊 Base de Datos

### Tablas principales:

- `profiles`: Información de usuarios y reputación
- `products`: Productos publicados
- `verification_requests`: Solicitudes de verificación VPP
- `reviews`: Reseñas de vendedores

Ver `supabase/schema.sql` para el esquema completo con RLS policies y triggers.

## 🎨 Categorías

El marketplace incluye categorías localizadas para Cochabamba:

- Electrónica
- Vehículos
- Inmuebles
- Hogar y Jardín
- Moda
- Deportes
- Servicios
- Bebés y Niños
- Libros y Música
- Mascotas
- Otros

## 🛠️ Scripts Disponibles

```bash
npm start          # Inicia Expo
npm run android    # Ejecuta en Android
npm run ios        # Ejecuta en iOS
npm run web        # Ejecuta en web
```

## 📝 Limitaciones del Prototipo

- **Sin pagos integrados:** Los pagos se coordinan externamente
- **Sin logística:** La entrega se coordina entre comprador y vendedor
- **Verificación manual:** Sin IA/ML para aprobación automática

## 🤝 Contribuir

Este es un proyecto académico. Para contribuir:

1. Fork el repositorio
2. Crea una rama (`git checkout -b feature/nueva-caracteristica`)
3. Commit cambios (`git commit -m 'Agregar característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Abre un Pull Request

## 📄 Licencia

Proyecto académico - Universidad [Nombre Universidad]

## 👥 Autores

- [Tu Nombre] - Desarrollo completo

## 🙏 Agradecimientos

- Supabase por el excelente backend-as-a-service
- Expo team por simplificar React Native
- Comunidad de React Native Paper
