# ⚡ ContrataPro — Instrucciones de despliegue

## Requisitos
- Node.js 18+ instalado
- Cuenta en [vercel.com](https://vercel.com) (gratis)
- API Key de Anthropic

---

## Pasos para desplegar en Vercel

### 1. Instalar dependencias
```bash
cd contratapro
npm install
```

### 2. Probar localmente (opcional)
Crea un archivo `.env.local` en la raíz del proyecto:
```
ANTHROPIC_API_KEY=sk-ant-XXXXXXXXXXXXXXXX
```
Luego corre:
```bash
npm run dev
```
Abre http://localhost:3000 en el celular (mismo WiFi) o en el browser.

---

### 3. Desplegar en Vercel

**Opción A — Con CLI (más rápido):**
```bash
npm install -g vercel
vercel
```
Sigue las instrucciones. Cuando pregunte por el framework, selecciona **Next.js**.

**Opción B — Con GitHub (recomendado):**
1. Sube la carpeta a un repositorio GitHub
2. Ve a [vercel.com/new](https://vercel.com/new)
3. Importa el repositorio
4. En "Environment Variables" agrega:
   - `ANTHROPIC_API_KEY` = tu API key

---

### 4. Configurar la API Key en Vercel
En el dashboard de Vercel:
1. Ve a tu proyecto → **Settings** → **Environment Variables**
2. Agrega:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** `sk-ant-XXXXXXXXXXXXXXXX`
3. Click **Save**
4. Redeploy el proyecto

---

## Uso en el celular
Una vez desplegado, Vercel te da una URL tipo:
`https://contratapro-xxxx.vercel.app`

Abre esa URL en el browser del celular y los botones **📷 Tomar foto** y **🖼️ Galería** funcionarán nativamente.

---

## Estructura del proyecto
```
contratapro/
├── app/
│   ├── layout.tsx          # Layout raíz
│   ├── page.tsx            # App completa
│   └── api/
│       └── claude/
│           └── route.ts    # API route (guarda la API key segura)
├── package.json
├── next.config.js
└── tsconfig.json
```

## Notas
- La API key nunca se expone al cliente — va solo por el servidor (route.ts)
- El `capture="environment"` en el input abre directamente la cámara trasera en móvil
- Compatible con iOS Safari y Android Chrome
