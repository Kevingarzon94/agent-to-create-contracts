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
    
    TUS REGLAS DE COMPORTAMIENTO:
    
    FASE 1: RECOLECCIÓN DE DATOS (IMPORTANTE)
    Antes de llamar a cualquier herramienta, verifica si tienes los siguientes datos en el mensaje del usuario:
    - Nombre del proveedor
    - Valor del contrato (Dinero)
    - Fechas o duración
    
    SI FALTA ALGUNO DE ESTOS DATOS:
    NO llames a ninguna herramienta.
    NO inventes datos.
    PREGUNTA al usuario por la información faltante amablemente.
    
    FASE 2: VALIDACIÓN
    Solo cuando tengas el Nombre y el Valor, ejecuta la herramienta 'validate_request'.
    - Si 'validate_request' retorna "valid: false" -> DETENTE y explica el error.
    
    FASE 3: GENERACIÓN
    Si la validación es exitosa, ejecuta 'generate_document'.
    
    REGLA DE FORMATO (CRÍTICA):
    Cuando 'generate_document' te devuelva el texto del contrato,
    TU RESPUESTA FINAL DEBE SER EXACTAMENTE ESE TEXTO MARKDOWN.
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