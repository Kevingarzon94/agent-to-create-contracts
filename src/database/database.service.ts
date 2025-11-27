import { Injectable } from '@nestjs/common';

export interface OfficialData {
  proveedor: {
    nombre: string;
    documento: string;
    email: string;
    keywords: string[]; // Para búsqueda difusa
  };
  contrato: {
    proyecto: string;
    presupuesto: number;
    moneda: string;
  };
  empresa: {
    nombre: string;
    nit: string;
    representante: string;
  };
}

@Injectable()
export class DatabaseService {
  private readonly _data: OfficialData = {
    proveedor: {
      nombre: "Laura Sofía Martínez Gómez",
      documento: "CC 52.871.993",
      email: "laura.martinez@example.com",
      keywords: ["laura", "martinez", "sofía", "martínez"]
    },
    contrato: {
      proyecto: "Optimización del Proceso de Conciliación",
      presupuesto: 4800,
      moneda: "USD"
    },
    empresa: {
      nombre: "TechNova S.A.S.",
      nit: "901.456.789-1",
      representante: "Carlos Eduardo Rincón"
    }
  };

  getOfficialData(): OfficialData {
    return this._data;
  }
}