# Household App

Una aplicación móvil para gestionar gastos compartidos entre miembros de un hogar. Mantiene un registro de quién debe qué a quién, con soporte para diferentes modelos de distribución de gastos.

## 🎯 Características Implementadas

### Gestión de Gastos
- ✅ Crear, editar y eliminar gastos
- ✅ Registrar categoría, monto, descripción y fecha
- ✅ Seleccionar quién paga y a quién se le distribuye
- ✅ Tres modelos de distribución:
  - **Partes iguales**: cada miembro paga lo mismo
  - **Proporcional al ingreso**: quién gana más, paga más
  - **Mixto**: 80% partes iguales + 20% proporcional

### Balance y Pagos
- ✅ Vista de balance en tiempo real
- ✅ Seguimiento de "quién debe qué"
- ✅ Lista de pagos pendientes con:
  - Nombres de quién paga y quién recibe
  - **Categoría del gasto** (ej: "Comida", "Servicios")
  - **Descripción** (ej: "Cena del viernes")
  - Monto adeudado
  - Estado del pago
- ✅ Actualización automática del balance al agregar/editar/eliminar gastos
- ✅ Cascade delete: al eliminar un gasto, se eliminan sus pagos asociados

### Gestión de Household
- ✅ Crear nuevos hogares
- ✅ Agregar miembros del hogar
- ✅ Asignar ingresos mensuales (para distribución proporcional)
- ✅ Seleccionar household activo

### Base de Datos
- ✅ WatermelonDB para sincronización offline-first
- ✅ AsyncStorage como respaldo
- ✅ Zustand para estado global reactivo

## 📱 Tecnologías Utilizadas

- **React Native 0.74.5** - Framework móvil
- **React 19.1.0** - Librería UI
- **Expo 54** - Toolchain para React Native
- **Zustand 5** - Manejo de estado
- **WatermelonDB 0.28** - Base de datos local
- **React Native Paper 5.15** - Componentes de UI
- **Expo Router 6** - Navegación
- **TypeScript 4.9** - Type safety

## 🚀 Instalación y Setup

### Requisitos Previos
- Node.js 16+
- npm o yarn
- Expo CLI: `npm install -g expo-cli`

### Instalación

```bash
# Clonar o descargar el proyecto
cd household-app

# Instalar dependencias
npm install --legacy-peer-deps

# Iniciar el servidor de desarrollo
npm start
```

### Notas sobre Dependencias

El proyecto usa `legacy-peer-deps` debido a que:
- React 19 requiere `react-native@0.81.5`
- Algunas librerías antiguas esperan React 16-18
- `legacy-peer-deps` permite que npm instale estas dependencias conflictivas de forma segura

## 📲 Ejecutar en Emuladores

### Android
```bash
npm run android
```

Requiere:
- Android Studio instalado
- Emulador de Android configurado

### iOS (solo macOS)
```bash
npm run ios
```

Requiere:
- Xcode instalado
- Simulador de iOS

### Web
```bash
npm run web
```

## 🏗️ Estructura del Proyecto

```
household-app/
├── app/                           # Rutas y pantallas
│   ├── (tabs)/                   # Navegación por tabs
│   │   ├── index.tsx            # Dashboard principal
│   │   ├── expenses.tsx         # Lista de gastos
│   │   └── members.tsx          # Gestión de miembros
│   ├── payments.tsx             # Pagos pendientes
│   ├── add-expense.tsx          # Crear/editar gastos
│   ├── create-household.tsx     # Crear hogar
│   └── onboarding.tsx           # Flujo inicial
│
├── src/
│   ├── components/              # Componentes reutilizables
│   │   ├── BalanceCard.tsx     # Tarjeta de balance
│   │   ├── ExpenseCard.tsx     # Tarjeta de gasto
│   │   ├── ExpenseForm.tsx     # Formulario de gastos
│   │   └── ...
│   │
│   ├── store/                   # Estado global (Zustand)
│   │   ├── expenseStore.ts
│   │   ├── paymentStore.ts
│   │   ├── memberStore.ts
│   │   └── householdStore.ts
│   │
│   ├── hooks/                   # Custom hooks
│   │   ├── useExpenses.ts
│   │   ├── usePayments.ts
│   │   ├── useMembers.ts
│   │   └── useHousehold.ts
│   │
│   ├── database/                # WatermelonDB
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   ├── migrations.ts
│   │   └── models/
│   │
│   └── utils/                   # Utilidades
│       ├── formatting.ts
│       └── expenseDistribution.ts
│
├── package.json                 # Dependencias
├── tsconfig.json               # Configuración TypeScript
├── eas.json                    # Configuración EAS Build
└── README.md                   # Este archivo
```

## 📊 Flujos Principales

### Crear un Gasto
1. Usuario toca el botón "+" en el dashboard
2. Completa el formulario:
   - Categoría (ej: "Comida")
   - Monto
   - Descripción (opcional)
   - Quién paga
   - A quiénes se distribuye
   - Fecha
3. El sistema calcula la distribución según el modelo del household
4. **Automáticamente crea pagos** con referencia a la categoría y descripción
5. El balance se actualiza en tiempo real

### Balance Reactivo
- El componente `BalanceCard` escucha cambios en el store de pagos
- Al agregar/editar/eliminar un gasto:
  1. Se actualiza el store de gastos
  2. Se crean/actualizan/eliminan pagos asociados
  3. El balance se recalcula automáticamente
  4. La UI se refleja sin necesidad de reload

## 🔄 Actualización Automática del Balance

El balance se actualiza automáticamente gracias a:

1. **Zustand Reactivity**: El `BalanceCard` se suscribe a cambios en `payments`
2. **Dependency Tracking**: El `useEffect` incluye `payments` en su dependency array
3. **Cascade Operations**:
   - Al eliminar un gasto → se eliminan sus pagos
   - Al crear un gasto → se crean sus pagos
   - El balance se recalcula en cada cambio

## 📦 Desplegar

### Android

**Para testing (APK - Recomendado en Windows):**
```bash
eas build --platform android --profile preview
```
Genera un APK que puedes instalar directamente en tu teléfono.

**Para Play Store (AAB):**
```bash
eas build --platform android --profile production
```
Genera un App Bundle (AAB) para publicar en Google Play.

### iOS

**Requisitos:**
- Cuenta de Apple Developer ($99/año)
- Certificados configurados en EAS

**Configurar certificados:**
```bash
eas credentials
```

**Para testing (TestFlight):**
```bash
eas build --platform ios --profile preview
```

**Para App Store:**
```bash
eas build --platform ios --profile production
eas submit --platform ios --latest
```

## 🔧 Configuración de EAS

El archivo `eas.json` está configurado con:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true,
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

## ⚠️ Problemas Conocidos y Soluciones

### Conflicto de versiones React
- **Problema**: React 19 vs React 16-18 en dependencias
- **Solución**: `legacy-peer-deps=true` en `.npmrc`

### Pagos sin categoría en datos antiguos
- **Problema**: Los pagos creados antes de agregar `category` no tendrán este campo
- **Solución**: Se migran automáticamente al cargar el store con valor vacío

## 🚧 Próximos Pasos

- [ ] Integración con backend (NestJS)
- [ ] Sincronización offline-first completa
- [ ] Autenticación de usuarios
- [ ] Compartir households entre usuarios
- [ ] Historial de pagos
- [ ] Reportes de gastos
- [ ] Notificaciones de pagos pendientes
- [ ] Dark mode
- [ ] Soporte para múltiples monedas

## 📝 Notas de Desarrollo

### Agregar una nueva característica
1. Crear el hook personalizado en `src/hooks/`
2. Definir el store en `src/store/` si es estado global
3. Crear componentes en `src/components/`
4. Agregar rutas en `app/`
5. Actualizar `README.md`

### Testing
```bash
npm test
```

### Build local (solo macOS/Linux)
```bash
# Android (solo en macOS/Linux)
eas build --platform android --local

# iOS (solo en macOS/Linux)
eas build --platform ios --local
```

**En Windows:** Usa los comandos de arriba (preview/production)

## 📄 Licencia

Privado

## 👨‍💻 Autor

Desarrollado por Kathleen Bucarito

---

**Última actualización**: Febrero 2026
