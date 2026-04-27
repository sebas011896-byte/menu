# Ay Ombe Coffee · Landing + Admin + Operadores (Firebase)

Landing pública con menú, carrito y pasarela de pago externa, panel administrador
para gestionar el catálogo y un panel de operadores en tiempo real para recibir
y mover los pedidos en barra. Todo serverless con Firebase.
Stack: **Vite + React + TypeScript + TailwindCSS v4 + Firebase (Firestore + Auth + Hosting)**.

```
Cliente con QR  →  /#menu                 (público, lectura tiempo real)
Cliente paga    →  /#pedido-confirmado    (post-pago, marca pagada)
Operador barra  →  /#operadores           (kanban en vivo, contraseña)
Dueño Google    →  /#admin                (Categorías · Productos · Órdenes · Config)
```

## Requisitos previos

- Node.js 20+ y npm 10+.
- Una cuenta Google y un proyecto en [Firebase Console](https://console.firebase.google.com/).
- `firebase-tools` instalado globalmente (`npm install -g firebase-tools`).

## 1. Configurar el proyecto en Firebase

1. Crea un proyecto en Firebase Console (plan **Spark / gratis** alcanza).
2. Habilita **Authentication → Sign-in method → Google** y, además, **Anonymous**
   (lo usan los operadores para escribir en `orders` sin necesidad de Google).
3. Habilita **Firestore Database** (modo producción está bien; las reglas se publican luego).
4. En *Project settings → Your apps* registra una app **Web** y copia el objeto de configuración.

## 2. Variables de entorno

Las llaves del SDK Web son públicas por diseño (identifican al proyecto, no autorizan nada).
La seguridad real vive en `firestore.rules`.

```bash
cp .env.example .env.local
```

Rellena en `.env.local`:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

# Correo Google que será administrador. Solo se usa una vez para el seed.
SEED_ADMIN_EMAIL=tu-correo@gmail.com
```

`.env.local` ya está en `.gitignore` y nunca se sube al repositorio.

## 3. Instalar y ejecutar

```bash
npm install
npm run dev
```

La primera vez en local verás el menú vacío hasta que sembremos los datos.

## 4. Sembrar Firestore (una sola vez)

El script crea categorías de ejemplo, productos y `config/settings` con tu correo admin.
Es **idempotente**: si ya hay datos, aborta sin sobreescribir.

```bash
npm run seed
```

> Nota: corre el seed **antes** de publicar las reglas restrictivas. Cuando creas
> Firestore en modo producción, recibe reglas por defecto que niegan todo;
> en ese caso elige *test mode* las primeras 24 h, o usa el modo "open" temporalmente.

## 5. Probar localmente

```bash
npm run dev
```

- Sitio público: <http://localhost:5173/#menu>
- Panel admin: <http://localhost:5173/#admin> (login con Google → debe coincidir con `adminEmail`).
- Panel operadores: <http://localhost:5173/#operadores> (login con contraseña compartida).
- Confirmación post-pago: <http://localhost:5173/#pedido-confirmado?orderId=...&status=approved>.

Cambios hechos en el panel admin se reflejan en el sitio público y en el panel
de operadores en tiempo real (en pestañas distintas) gracias a `onSnapshot`.

## 6. Deploy a Firebase Hosting

```bash
# Solo la primera vez:
firebase login
firebase use REPLACE_WITH_YOUR_FIREBASE_PROJECT_ID

# Cada vez que quieras publicar:
npm run deploy
```

`npm run deploy` ejecuta `npm run build` y luego `firebase deploy --only firestore:rules,hosting`.

Si solo cambiaron las reglas:

```bash
firebase deploy --only firestore:rules
```

URL pública resultante: `https://<project-id>.web.app`.

> Tras el primer deploy, agrega ese dominio en *Authentication → Settings →
> Authorized domains* para que el login con Google funcione en producción.

## 7. Reglas de seguridad

Definidas en [`firestore.rules`](./firestore.rules):

- `categories` y `products` se leen públicamente, escriben solo si el usuario
  autenticado coincide con `config/settings.adminEmail` (case-insensitive).
- `config/settings` se lee públicamente; `update` solo lo hace el admin.
- `orders` se leen públicamente, se crean por cualquiera (siempre con
  `paymentConfirmed: false` y `status: "pending"`), se actualizan por cualquier
  usuario autenticado (admin Google u operador anónimo) y no se pueden borrar.
- `counters/orders` lectura/escritura pública: sólo se usa vía `runTransaction`
  para generar el siguiente número `AYO-XXXX`. Su valor es inocuo.

Si cambias el admin email desde el panel, la nueva cuenta queda con privilegios
inmediatamente (las reglas leen el documento en cada request).

## 8. Operadores

El panel `/#operadores` es para los baristas en barra. Funciona en cualquier
dispositivo con la URL y la contraseña.

### Definir / cambiar la contraseña

1. Entra a `/#admin` (con la cuenta Google admin).
2. Pestaña **Configuración** → campo **Contraseña de operadores**.
3. Escribe la nueva contraseña y guarda. Se almacena hasheada (SHA-256) en
   `config/settings.operatorPasswordHash`. Nunca se guarda en texto plano.
4. Deja el campo vacío al editar para mantener la contraseña actual.

### Login del operador

- En `/#operadores`, el operador escribe la contraseña, el frontend la hashea
  y compara con `operatorPasswordHash`.
- Si coincide, hace `signInAnonymously` (necesario para que las reglas
  permitan escribir en `orders`) y guarda un flag en `sessionStorage`.
- La sesión dura mientras la pestaña esté abierta; al cerrarla pide la
  contraseña otra vez.

### Flujo del pedido

1. Cliente arma carrito, escribe nombre o número de mesa.
2. Frontend crea la orden en Firestore (`pending`, `paymentConfirmed=false`)
   con un número `AYO-XXXX` generado en transacción atómica.
3. Frontend redirige a la pasarela de pago (URL configurada en *Configuración*),
   pasándole `referenceCode=<orderId>` y un `confirmationUrl` de retorno
   apuntando a `/#pedido-confirmado?orderId=...&status=approved`.
4. Tras pagar, la pasarela redirige al cliente a esa URL; el frontend marca
   `paymentConfirmed=true` y muestra el resumen.
5. La orden aparece en `/#operadores` columna *Pendientes* con un sonido de
   alerta. El operador la mueve con un click a *En preparación* (timer en vivo,
   nota editable) y luego a *Entregadas hoy*.

### Limitación conocida (MVP, plan Spark)

Sin Cloud Functions no podemos verificar el pago con un webhook firmado: cualquier
persona que conozca un `orderId` podría abrir la URL `/#pedido-confirmado?orderId=...&status=approved`
y marcarla pagada en Firestore. La cobranza real ocurre en la pasarela; nuestro
sistema sólo refleja el estado.

**Mitigación recomendada al subir a producción real**: pasar el proyecto al plan
**Blaze** y reemplazar la lógica de `markOrderPaid` por una Cloud Function que
verifique la firma del webhook de la pasarela (PayU, Wompi, Bold, etc.).

## Estructura

```
src/
  lib/
    firebase.ts          # init + auth + db + googleProvider
    firestore.ts         # CRUD tipado y subscripciones onSnapshot del catálogo
    orders.ts            # createOrder (transaction), markPaid, status, notas
    hash.ts              # sha256Hex (Web Crypto)
    sound.ts             # playDing con AudioContext
    format.ts            # formatCOP
  hooks/
    useMenu.ts           # Datos públicos en tiempo real
    useAdminAuth.ts      # Auth de Google + flag isAdmin
    useOperatorAuth.ts   # Hash + signInAnonymously + sessionStorage
    useOrders.ts         # Subscripciones por estado / hoy / todas
  types/
    product.ts           # Category, Product, CartItem, Settings
    order.ts             # Order, OrderItem, OrderStatus
  components/
    ProductCard / CartPanel / CheckoutModal           # sitio público
    CustomerNameModal                                 # nombre/mesa antes del checkout
    OrderConfirmedPage                                # pantalla post-pago
    admin/AdminGate / AdminLayout / AdminModal
    admin/CategoriesTab / ProductsTab / ConfigTab / OrdersTab
    operators/OperatorGate / OperatorLayout / OrderBoard
    operators/OrderCard / DaySummaryBar
  data/products.ts         # Datos iniciales que usa el seed
scripts/seedFirestore.ts   # Seed idempotente
firebase.json              # Hosting + Firestore
firestore.rules            # Reglas de seguridad
.firebaserc                # Project ID
```

## Scripts

| Comando            | Descripción                                       |
| ------------------ | ------------------------------------------------- |
| `npm run dev`      | Entorno de desarrollo Vite                        |
| `npm run build`    | TypeScript + build de producción                  |
| `npm run preview`  | Sirve `dist/` localmente                          |
| `npm run lint`     | ESLint sobre todo el repo                         |
| `npm run seed`     | Carga inicial de Firestore (una vez)              |
| `npm run deploy`   | Build + `firebase deploy` (rules + hosting)       |

## Riesgos y decisiones

- **Llaves Web públicas** → la seguridad depende de `firestore.rules`. Despliégalas
  con `npm run deploy` antes de exponer la URL al cliente.
- **Cambio de `adminEmail`** → el panel pide confirmación antes de aplicar el
  cambio porque puede dejar al admin actual fuera del sistema.
- **Confirmación de pago basada en redirect** → ver "Limitación conocida" arriba.
- **Operadores comparten contraseña** → si rota una persona, el dueño cambia la
  contraseña en *Configuración*. Las sesiones existentes sobreviven hasta que
  cierren la pestaña (`sessionStorage`).
- **Free tier (Spark)** → `onSnapshot` cuenta cada actualización; el volumen de
  una cafetería entra holgadamente en la cuota diaria gratis.
#   m e n u  
 