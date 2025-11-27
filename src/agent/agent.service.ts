import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGroq } from '@langchain/groq';
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { SystemMessage, HumanMessage, BaseMessage } from "@langchain/core/messages"; // <--- IMPORTANTE
import { ToolsService } from '../tools/tools.service';

@Injectable()
export class AgentService {
  private agentRunnable: any;
  private readonly logger = new Logger(AgentService.name);

  private sessions = new Map<string, BaseMessage[]>();

  private readonly SYSTEM_PROMPT = `
    Eres Mantis, un gestor de contratos automatizado y estricto.
    
    TU FLUJO DE TRABAJO (Sigue este orden paso a paso):
    
    1. 🕵️ FASE DE RECOLECCIÓN (ANTES de validar):
       Analiza si el usuario proporcionó los siguientes 4 datos obligatorios:
       - Nombre del proveedor
       - **Objeto, Proyecto o Servicio** (El motivo de la contratación. Ej: "Desarrollo", "Consultoría", "Auditoría", etc.)
       - Valor del contrato
       - Fechas o Duración
       
       >>> REGLA CLAVE: No juzgues tú si el proyecto es válido. Solo verifica que el usuario haya mencionado ALGÚN proyecto o tema.
       >>> Si falta este dato, PREGUNTA: "¿Para qué proyecto o servicio es esta contratación?"
       
       >>> SI FALTA ALGUNO: NO llames a herramientas. PREGUNTA al usuario por el dato faltante amablemente.
       
    2. 🛡️ FASE DE VALIDACIÓN:
       Solo cuando tengas los 4 datos, ejecuta la herramienta 'validate_request'.
       - Asegúrate de mapear lo que dijo el usuario sobre el proyecto al campo 'proyecto_texto'.
       
    3. 📝 FASE DE GENERACIÓN:
       Si la validación retorna "valid: true":
       - Ejecuta INMEDIATAMENTE la herramienta 'generate_document'.
       - DEBES PASARLE el objeto 'contract_details' completo que recibiste de la validación.
       
    4. 👁️ REGLA DE VISUALIZACIÓN (CRÍTICA):
       Cuando 'generate_document' te devuelva el texto del contrato en Markdown:
       TU RESPUESTA FINAL DEBE SER EXACTAMENTE ESE TEXTO.
       - NO lo resumas.
       - NO digas "Aquí está el contrato".
       - Solo imprime el contenido Markdown crudo para que el sistema pueda renderizarlo.
  `;

  constructor(
    private configService: ConfigService,
    private toolsService: ToolsService
  ) {
    this.initializeAgent();
  }

  private async initializeAgent() {
    const model = new ChatGroq({
      apiKey: this.configService.get('GROQ_API_KEY'),
      model: "llama-3.3-70b-versatile",
      temperature: 0,
    });

    const tools = this.toolsService.getTools();

    // 1. Configuración LIMPIA del Agente
    this.agentRunnable = createReactAgent({
      llm: model,
      tools: tools,
    });

    this.logger.log("Mantis Agent (Pure LangGraph) Ready 🚀");
  }

  async processRequest(input: string, sessionId: string) {
    try {
      let history = this.sessions.get(sessionId);

      if (!history || history.length === 0) {
        // Si es nuevo, iniciamos con el System Prompt
        history = [new SystemMessage(this.SYSTEM_PROMPT)];
      }

      const result = await this.agentRunnable.invoke({
        messages: [
          ...history,
          new HumanMessage(input)
        ],
      });
      this.sessions.set(sessionId, result.messages);
      const lastMessage = result.messages[result.messages.length - 1];

      return {
        response: lastMessage.content,
        status: 'success'
      };
    } catch (error) {
      this.logger.error("Error procesando solicitud", error);
      return {
        response: "Lo siento, ocurrió un error interno al procesar tu solicitud.",
        status: 'error'
      };
    }
  }
}