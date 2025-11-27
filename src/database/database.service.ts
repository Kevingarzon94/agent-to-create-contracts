import { Injectable } from '@nestjs/common';

// 1. Definimos la estructura de un Proyecto individual
export interface ProyectoOficial {
  id: string;
  nombre: string;
  servicio: string;
  presupuesto: number;
  moneda: string;
  fecha_inicio: string;
  fecha_fin: string;
  entregables: string[];
  keywords: string[]; // Palabras clave para identificar este proyecto
}

// 2. Estructura principal de la Base de Datos
export interface OfficialData {
  proveedor: {
    nombre: string;
    documento: string;
    email: string;
    telefono: string;
    keywords: string[];
  };
  // AHORA ES UN ARRAY 👇
  proyectos_validos: ProyectoOficial[];

  empresa: {
    nombre: string;
    nit: string;
    representante: string;
    direccion: string;
    email: string;
  };
}

@Injectable()
export class DatabaseService {
  private readonly _data: OfficialData = {
    proveedor: {
      nombre: "Laura Sofía Martínez Gómez",
      documento: "CC 52.871.993",
      email: "laura.martinez@example.com",
      telefono: "+57 310 555 9080",
      keywords: ["laura", "martinez", "sofía"]
    },

    // AQUÍ ESTÁ LA MAGIA DE LA ESCALABILIDAD 👇
    proyectos_validos: [
      {
        id: "PROJ-001",
        nombre: "Optimización del Proceso de Conciliación",
        servicio: "Consultoría en automatización de procesos y conciliación contable",
        presupuesto: 4800,
        moneda: "USD",
        fecha_inicio: "2026-01-15",
        fecha_fin: "2026-04-15",
        entregables: [
          "Diagnóstico inicial",
          "Plan de automatización",
          "Piloto funcional",
          "Informe final de cierre"
        ],
        keywords: ["conciliación", "conciliacion", "automatización", "contable"]
      },
      {
        id: "PROJ-002",
        nombre: "Migración de Infraestructura a AWS",
        servicio: "Servicios de arquitectura y migración cloud",
        presupuesto: 12000,
        moneda: "USD",
        fecha_inicio: "2026-02-01",
        fecha_fin: "2026-06-30",
        entregables: [
          "Arquitectura de referencia",
          "Migración de base de datos",
          "Despliegue de microservicios"
        ],
        keywords: ["aws", "nube", "cloud", "migración", "infraestructura"]
      }
    ],

    empresa: {
      nombre: "TechNova S.A.S.",
      nit: "901.456.789-1",
      representante: "Carlos Eduardo Rincón (CEO)",
      direccion: "Cra. 45 #100–32, Bogotá",
      email: "contratos@technova.co"
    }
  };

  getOfficialData() { return this._data; }
}