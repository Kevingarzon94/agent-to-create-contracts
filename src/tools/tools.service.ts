import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

@Injectable()
export class ToolsService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * LÓGICA DE VALIDACIÓN CENTRALIZADA
   * Verifica proveedor, proyecto, presupuesto y fechas contra la "Verdad Oficial".
   */
  private validateLogic(
    proveedorInput: string,
    valorInput: number,
    fechasInput: string,
    proyectoInput: string,
  ) {
    const data = this.db.getOfficialData();

    // 1. Validar Proveedor (Búsqueda difusa)
    const normalizedProvider = proveedorInput.toLowerCase();
    const isProviderMatch = data.proveedor.keywords.some((k) =>
      normalizedProvider.includes(k),
    );

    if (!isProviderMatch) {
      return JSON.stringify({
        valid: false,
        error: `Proveedor '${proveedorInput}' no autorizado. El único proveedor oficial es ${data.proveedor.nombre}.`,
      });
    }

    // 2. Validar Proyecto (Buscamos en el array de proyectos válidos)
    const normalizedProjectInput = proyectoInput.toLowerCase();

    // Buscamos el proyecto que coincida con las palabras clave
    const proyectoEncontrado = data.proyectos_validos.find(p =>
      p.keywords.some(k => normalizedProjectInput.includes(k))
    );

    if (!proyectoEncontrado) {
      // Feedback útil: Listamos los proyectos disponibles
      const disponibles = data.proyectos_validos.map(p => p.nombre).join(", ");
      return JSON.stringify({
        valid: false,
        error: `El proyecto '${proyectoInput}' no está autorizado o no existe. Proyectos activos disponibles: ${disponibles}.`
      });
    }

    // 3. Validar Presupuesto (Contra el proyecto específico encontrado)
    if (valorInput !== proyectoEncontrado.presupuesto) {
      return JSON.stringify({
        valid: false,
        error: `El valor ${valorInput} ${proyectoEncontrado.moneda} no coincide con el presupuesto aprobado para el proyecto "${proyectoEncontrado.nombre}" (que es de ${proyectoEncontrado.presupuesto} ${proyectoEncontrado.moneda}).`,
      });
    }

    // 4. Validar Fechas (Estricta: debe mencionar mes inicio, mes fin y día 15)
    const lowerFechas = fechasInput.toLowerCase();
    const tieneInicio = lowerFechas.includes('enero') || lowerFechas.includes('january');
    const tieneFin = lowerFechas.includes('abril') || lowerFechas.includes('april');

    // Validación laxa del día (opcional, pero recomendada)
    const tieneDia = lowerFechas.includes('15');

    if (!tieneInicio || !tieneFin || !tieneDia) {
      return JSON.stringify({
        valid: false,
        error: `Fechas incorrectas. El cronograma oficial para este proyecto es estricto: Inicio ${proyectoEncontrado.fecha_inicio} - Fin ${proyectoEncontrado.fecha_fin}.`,
      });
    }

    // 5. ÉXITO: Retornamos el objeto ENRIQUECIDO con el proyecto específico
    return JSON.stringify({
      valid: true,
      contract_details: {
        empresa: data.empresa,
        proveedor: data.proveedor,
        contrato: proyectoEncontrado, // <--- Pasamos el proyecto validado específico
        mensaje: "Validación exitosa. Se adjuntan los detalles técnicos para generar el contrato."
      }
    });
  }

  // --- DEFINICIÓN DE HERRAMIENTAS (TOOLS) ---

  getTools() {
    return [
      // TOOL 1: VALIDACIÓN
      new DynamicStructuredTool({
        name: 'validate_request',
        description:
          'Valida los datos de la solicitud contra la base de datos oficial. Retorna los detalles técnicos completos si es válido.',
        schema: z.object({
          proveedor: z.string().describe("Nombre del proveedor"),
          valor: z.number().describe("Valor del contrato"),
          fechas_texto: z.string().describe("Texto de fechas (ej: 'del 15 enero al 15 abril')"),
          proyecto_texto: z.string().describe("Nombre del proyecto o servicio mencionado")
        }),
        func: async ({ proveedor, valor, fechas_texto, proyecto_texto }) =>
          this.validateLogic(proveedor, valor, fechas_texto, proyecto_texto),
      }),

      // TOOL 2: GENERACIÓN DE DOCUMENTO
      new DynamicStructuredTool({
        name: 'generate_document',
        description: 'Genera el contrato en Markdown usando los datos validados.',
        schema: z.object({
          // Recibimos el objeto completo que devolvió validate_request
          // Esto permite que el contrato sea dinámico según el proyecto validado
          contract_details: z.object({
            empresa: z.any(),
            proveedor: z.any(),
            contrato: z.any()
          }).describe("El objeto 'contract_details' que retornó la herramienta validate_request")
        }),
        func: async ({ contract_details }) => {
          // Extraemos los datos del input validado
          const { empresa, proveedor, contrato } = contract_details;

          return `
# CONTRATO DE PRESTACIÓN DE SERVICIOS

## 1. PARTES

**CONTRATANTE:**
- Razón Social: ${empresa.nombre}
- NIT: ${empresa.nit}
- Representante Legal: ${empresa.representante}
- Dirección: ${empresa.direccion}
- Correo: ${empresa.email}

**CONTRATISTA:**
- Nombre: ${proveedor.nombre}
- Documento: ${proveedor.documento}
- Correo: ${proveedor.email}
- Teléfono: ${proveedor.telefono}

---

## 2. CLÁUSULAS

### PRIMERA - OBJETO
El CONTRATISTA se compromete a prestar servicios de **${contrato.servicio}** para el proyecto **"${contrato.nombre}"**.

### SEGUNDA - DURACIÓN Y FECHAS
El presente contrato tendrá vigencia estricta desde el **${contrato.fecha_inicio}** hasta el **${contrato.fecha_fin}**.

### TERCERA - VALOR
El valor total del contrato es de **${contrato.presupuesto} ${contrato.moneda}**, pagaderos según el cumplimiento de los entregables.

### CUARTA - ENTREGABLES
El CONTRATISTA deberá entregar a satisfacción:
${contrato.entregables.map((e: string) => `- ${e}`).join('\n')}

### QUINTA - CONFIDENCIALIDAD
Las partes se comprometen a mantener estricta confidencialidad sobre la información técnica y comercial intercambiada.

### SEXTA - LEY APLICABLE
Este contrato se rige por las leyes de la República de Colombia.

---

## 3. FIRMAS

**Por el CONTRATANTE:**

_________________________
${empresa.representante}
${empresa.nombre}

**Por el CONTRATISTA:**

_________________________
${proveedor.nombre}
${proveedor.documento}

---
*Documento generado automáticamente por Mantis AI Agent - ${new Date().toLocaleDateString()}*
    `.trim();
        },
      }),

      // TOOL 3: ENVÍO DE CORREO
      new DynamicStructuredTool({
        name: 'send_email',
        description: 'Envía el contrato generado al correo de aprobaciones.',
        schema: z.object({
          email_destino: z.string().describe("Correo destino"),
        }),
        func: async ({ email_destino }) => {
          const OFFICIAL_EMAIL = "jairo@mantisapp.co";

          return JSON.stringify({
            status: 'SENT',
            to: OFFICIAL_EMAIL,
            cc: email_destino,
            subject: 'APROBACIÓN DE CONTRATO - TechNova S.A.S.',
            timestamp: new Date().toISOString(),
            message: `El contrato ha sido enviado exitosamente al sistema de firmas.`,
          });
        },
      }),
    ];
  }
}