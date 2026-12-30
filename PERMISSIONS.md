# 👥 Sistema de Permisos y Roles - VoluntALIA

## 📋 Roles del Sistema

### 🔵 **COORDINATOR** (Coordinador)
Gestiona la organización, voluntarios y actividades. Tiene acceso completo a todas las funcionalidades administrativas.

### 🟢 **VOLUNTEER** (Voluntario)
Usuario estándar que participa en actividades. Tiene acceso limitado a sus propios datos y actividades asignadas.

### 🟠 **LEGAL** (Legal)
Gestiona los documentos reservados, que solo ven este rol y los coordinadores. No accede a voluntarios, actividades ni horas.

### 🔴 **ADMIN** (Administrador)
*Rol futuro - no implementado aún*

---

## 🔐 Matriz de Permisos por Página

| Página | Ruta | COORDINATOR | VOLUNTEER | LEGAL | Notas |
|--------|------|-------------|-----------|-------|-------|
| **Dashboard** | `/` | ✅ Datos de la organización y horas por revisar | ✅ Sus actividades y sus horas | ✅ Cifras y últimos documentos reservados | El contenido depende del rol |
| **Profile** | `/profile` | ✅ Su propio perfil | ✅ Su propio perfil | ✅ Su propio perfil | Todos pueden editar su perfil |
| **Change password** | `/change-password` | ✅ | ✅ | ✅ | Única página disponible hasta cambiar la contraseña inicial. Después se cambia desde Profile (y Settings) |
| **Volunteers** | `/volunteers` | ✅ Ver/gestionar todos | ❌ Sin acceso | ❌ Sin acceso | Solo COORDINATOR. Puede cambiar el correo y el rol de los demás, no los suyos |
| **Activities** | `/activities` | ✅ CRUD completo | ❌ Sin acceso | ❌ Sin acceso | Solo COORDINATOR puede crear/editar |
| **Projects** | `/projects`, `/projects/:id` | ✅ Todos: crear, editar y borrar | ✅ Los suyos. La persona responsable también lo edita y añade o quita participantes y actividades | ❌ Sin acceso | Solo COORDINATOR crea, borra y elige a la persona responsable. Borrar un proyecto conserva sus actividades y horas |
| **Hours** | `/hours` | ✅ Sus horas y las pendientes de todos | ✅ Sus horas | ❌ Sin acceso | COORDINATOR aprueba o rechaza desde «To Review», el Dashboard o el perfil del voluntario, también las suyas. Para todos: 40 h por semana, sin semanas futuras y solo en actividades asignadas |
| **Resources** | `/resources` | ✅ Gestionar recursos | ✅ Ver y descargar los generales | ✅ Ver y descargar todos; subir reservados y borrar los suyos | Los reservados no aparecen para VOLUNTEER. Solo COORDINATOR decide cuáles lo son. Cada COORDINATOR ve el botón de borrar en los recursos que ha subido |
| **Notifications** | `/notifications` | ✅ Enviar/recibir | ✅ Leer las suyas | ✅ Leer las suyas | Solo COORDINATOR puede enviar |
| **Settings** | `/settings` | ✅ Su propia configuración | ✅ Su propia configuración | ✅ Su propia configuración | |

---

## 🛡️ Componentes de Seguridad

### **ProtectedRoute**
Componente que valida autenticación y roles antes de permitir acceso a rutas.

**Ubicación:** `src/components/ProtectedRoute.tsx`

**Uso:**
```tsx
<ProtectedRoute allowedRoles={['COORDINATOR']}>
  <MiComponente />
</ProtectedRoute>
```

### **Navigation**
El menú de navegación filtra automáticamente las opciones según el rol del usuario.

**Ubicación:** `src/components/Navigation.tsx`

---

## ✅ Verificaciones Implementadas

### 1. **Navigation Component** ✅
- Desktop y Mobile navigation filtran opciones por rol
- Solo muestra enlaces permitidos para cada usuario

### 2. **Protected Routes** ✅
- Todas las rutas sensibles protegidas con `allowedRoles`
- Redirige a `/unauthorized` si no tiene permisos

### 3. **Route Protection in App.tsx** ✅
```tsx
// Ejemplo de rutas protegidas
<Route path="/volunteers" element={
  <ProtectedRoute allowedRoles={['COORDINATOR']}>
    <Volunteers />
  </ProtectedRoute>
} />
```

---

## 📊 Dashboard por rol

- **COORDINATOR:** cifras globales, próximas actividades de la organización y horas pendientes de revisar
- **VOLUNTEER:** sus actividades asignadas, sus horas del mes, las pendientes de aprobar y sus últimos registros
- **LEGAL:** cuántos documentos hay y los últimos reservados

---

## 🔧 Configuración de Permisos

Los permisos están configurados en:
- `src/config/permissions.ts` - Configuración centralizada
- `src/components/Navigation.tsx` - Filtrado de menú
- `src/App.tsx` - Protección de rutas

---

## 📝 Guía para Desarrolladores

### Agregar una nueva ruta protegida:

1. **En App.tsx:**
```tsx
<Route path="/nueva-ruta" element={
  <ProtectedRoute allowedRoles={['COORDINATOR', 'VOLUNTEER']}>
    <NuevoComponente />
  </ProtectedRoute>
} />
```

2. **En Navigation.tsx:**
```tsx
{ 
  name: "Nueva Sección", 
  href: "/nueva-ruta", 
  icon: IconName, 
  roles: ['COORDINATOR', 'VOLUNTEER'] 
}
```

3. **En permissions.ts:**
```tsx
NUEVA_RUTA: ['COORDINATOR', 'VOLUNTEER']
```

### Verificar rol en componentes:

```tsx
import { useAuth } from '@/contexts/AuthContext';

const MiComponente = () => {
  const { user } = useAuth();
  
  const isCoordinator = user?.role === 'COORDINATOR';
  
  return (
    <>
      {isCoordinator && (
        <Button>Solo para Coordinadores</Button>
      )}
    </>
  );
};
```

---

## 🧪 Testing

### Manual Testing Checklist:
- [ ] Login como COORDINATOR → Verificar acceso a todas las páginas
- [ ] Login como VOLUNTEER → Verificar acceso limitado
- [ ] Intentar acceder a URLs restringidas directamente
- [ ] Verificar que el menú muestre solo opciones permitidas
- [ ] Probar en mobile (menú hamburguesa)

### Endpoints de Testing:
- Login COORDINATOR: `/auth/login` con credenciales de coordinador
- Login VOLUNTEER: `/auth/login` con credenciales de voluntario

---

## 📅 Última Actualización
**Fecha:** 2026-12-30 (Proyectos)
**Estado:** Revisado el 2026-08-17 — la matriz de permisos y el comportamiento descrito en este documento se verificaron línea por línea contra el código real (incluyendo que `/unauthorized` ya está registrado como ruta real).

---

## 🔗 Referencias

- [AuthContext.tsx](src/contexts/AuthContext.tsx) - Contexto de autenticación
- [ProtectedRoute.tsx](src/components/ProtectedRoute.tsx) - Componente de protección
- [permissions.ts](src/config/permissions.ts) - Configuración de permisos
