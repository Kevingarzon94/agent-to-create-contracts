import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

@Injectable()
export class ToolsService {
  constructor(private readonly db: DatabaseService) {}

  private validateLogic(proveedorInput: string, valorInput: number) {
    const data = this.db.getOfficialData();

    // 1. Validación Difusa de Nombre (Case insensitive)
    const normalizedInput = proveedorInput.toLowerCase();
    const isMatch = data.proveedor.keywords.some((k) =>
      normalizedInput.includes(k),
    );

    if (!isMatch) {
      return JSON.stringify({
        valid: false,
        error: `Proveedor '${proveedorInput}' no autorizado. El único proveedor oficial es ${data.proveedor.nombre}.`,
      });
    }

    // 2. Validación de Presupuesto
    if (valorInput !== data.contrato.presupuesto) {
      return JSON.stringify({
        valid: false,
        error: `El valor ${valorInput} no coincide con el presupuesto aprobado de ${data.contrato.presupuesto} ${data.contrato.moneda}.`,
      });
    }

    return JSON.stringify({
      valid: true,
      official_data: data, // Retornamos los datos limpios al agente
    });
  }

  // --- DEFINICIÓN DE HERRAMIENTAS PARA EL AGENTE ---

  getTools() {
    return [
      // TOOL 1: VALIDACIÓN
      new DynamicStructuredTool({
        name: 'validate_request',
        description:
          'Valida proveedor y presupuesto contra la base de datos oficial. OBLIGATORIO ejecutar esto primero.',
        schema: z.object({
          proveedor: z.string(),
          valor: z.number()
        }),
        func: async ({ proveedor, valor }) =>
          this.validateLogic(proveedor, valor),
      }),

      // TOOL 2: GENERACIÓN DE DOCUMENTO
      new DynamicStructuredTool({
        name: 'generate_document',
        description:
          'Genera el texto del contrato. Solo usar si validate_request fue exitoso.',
        schema: z.object({
          contractorName: z.string(),
          amount: z.number(),
          dates: z.string().describe('Rango de fechas del contrato'),
        }),
        func: async ({ contractorName, amount, dates }) => {
          const data = this.db.getOfficialData();
          // Generación simple de Markdown
          return `
          # CONTRATO DE PRESTACIÓN DE SERVICIOS

          **CONTRATANTE:** ${data.empresa.nombre}
          **CONTRATISTA:** ${contractorName}
          **VALOR:** ${amount} USD
          **FECHAS:** ${dates}

          Este documento certifica el acuerdo para el proyecto "${data.contrato.proyecto}".
          Firma: ___________________ (${data.empresa.representante})
          `.trim();
        },
      }),

      // TOOL 3: ENVÍO DE CORREO
      new DynamicStructuredTool({
        name: 'send_email',
        description: 'Envía el contrato al correo oficial.',
        schema: z.object({ targetEmail: z.string() }),
        func: async ({ targetEmail }) =>
          JSON.stringify({
            status: 'SENT',
            to: targetEmail,
            timestamp: new Date(),
          }),
      }),
    ];
  }
}
