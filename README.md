# 🦗 Mantis AI Agent - Backend Server

Servidor backend construido con **NestJS** que implementa un agente de inteligencia artificial autónomo utilizando **LangChain** y **Groq (Llama 3)**.

Este servidor actúa como un orquestador **MCP (Model Context Protocol)** que recibe solicitudes en lenguaje natural, valida la información contra una "Fuente de Verdad" estricta, genera contratos legales y simula su envío.

## 🚀 Características

* **Arquitectura Modular:** Separación clara entre Agente (Cerebro), Herramientas (Brazos) y Datos (Memoria).
* **Validación Estricta:** Impide la generación de contratos si el proveedor, presupuesto o proyecto no coinciden con los datos oficiales.
* **Memoria Conversacional:** Soporte para sesiones (Session ID) para mantener el contexto de la charla.
* **Stack Moderno:** NestJS + LangGraph + Zod + TypeScript.

## 📋 Prerrequisitos

* Node.js (v18 o superior)
* npm

## 🛠️ Configuración e Instalación

1.  **Clonar el repositorio y entrar a la carpeta:**
    ```bash
    cd mantis-server
    ```

2.  **Instalar dependencias:**
    ```bash
    npm install
    ```
    *(Nota: Esto instalará automáticamente las versiones compatibles de LangChain 0.3.x y LangGraph).*

3.  **Configurar Variables de Entorno:**
    Crea un archivo `.env` en la raíz del proyecto y agrega tu clave de API de Groq:

    ```env
    PORT=3000
    GROQ_API_KEY=gsk_tu_clave_de_groq_aqui
    ```
    *Puedes obtener una clave gratuita en [console.groq.com](https://console.groq.com).*

## ▶️ Ejecución

Para iniciar el servidor en modo desarrollo (con recarga automática):

```bash
npm run start:dev

El servidor estará escuchando en http://localhost:3001.

📡 Uso de la API

El agente expone un único endpoint para procesar mensajes.

POST /agent/process

Cuerpo de la solicitud (JSON):

{
  "message": "Necesito contratar a Laura Martínez para el proyecto de conciliación por 4800 USD.",
  "sessionId": "sesion-123"
}
Respuesta Exitosa:
{
  "response": "# CONTRATO DE PRESTACIÓN DE SERVICIOS\n\n**CONTRATANTE:** TechNova S.A.S...",
  "status": "success"
}

📂 Estructura del Proyecto

    src/agent: Lógica del LLM (LangGraph), Prompting y manejo de sesiones.

    src/tools: Definición de herramientas (Tools) y esquemas de validación Zod.

    src/database: Datos simulados (Mock DB) que actúan como la fuente de verdad.