import Dexie from "dexie";
import type { Table } from "dexie";
import type { GeoJSON, Geometry } from "geojson";

export interface PontoInteresseDB {
  id: number;
  trilha_id: number;
  nome: string;
  descricao: string;
  planta?: string;
  latitude?: number | null;
  longitude?: number | null;
}

interface RamalDB {
  nome: string;
  descricao: string;
  id: number | string;
}

export interface TrilhaDB {
  id: number;
  nome: string;
  cor_identificacao: string;
  dificuldade: string;
  extensao: string;
  duracao: string;
  descricao_curta: string;
  descricao: string;
  equipamento_recomendado: string;
  atencao: string;
  pontos_interesse: PontoInteresseDB[];
  ramais: RamalDB[];
  pontos_no_mapa: number[];
  geometria?: GeoJSON<Geometry | null> | null;
}

export interface InformacaoParqueDB {
  id: number;
  titulo: string;
  conteudo: string;
}

export interface ImagemDB {
  id: number;
  trilha_id?: number | null;
  ponto_interesse_id?: number | null;
  caminho_arquivo: string;
  legenda?: string;
  arquivo?: Blob;
  url_local?: string;
}

export interface MetadataDB {
  chave: string;
  valor: string;
}

export interface SobreDB {
  id: number;

  descricao: string;
  descricao_banner_inicio?: string | null;

  acessibilidade_titulo: string;
  acessibilidade_descricao: string;

  visitas_grupo_titulo: string;
  visitas_grupo_descricao: string;

  horario_titulo: string;
  horario_descricao: string;

  endereco_titulo: string;
  endereco_descricao: string;

  email_agendamento: string;
  link_mapa: string;

  created_at?: string;
  updated_at?: string;
}

export interface EspacoParqueDB {
  id: number;
  titulo: string;
  descricao: string;
  imagem_id?: number | null;
  ordem: number;
  caminho_imagem_local?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LinksDB {
  id: number;
  Instagram: string | null;
  Whatsapp: string | null;
  email: string | null;
  created_at?: string;
}

export class JuqueriquereDB extends Dexie {
  trilhas!: Table<TrilhaDB>;
  pontos_interesse!: Table<PontoInteresseDB>;
  ramais!: Table<RamalDB>;
  informacoes_parque!: Table<InformacaoParqueDB>;
  imagens!: Table<ImagemDB>;
  metadata!: Table<MetadataDB>;
  sobre!: Table<SobreDB, number>;
  espacos_parque!: Table<EspacoParqueDB, number>;
  links!: Table<LinksDB, number>;

  constructor() {
    super("JuqueriquereDB");

    this.version(1).stores({
      trilhas: "id",
      pontos_interesse: "id,trilha_id",
      ramais: "id",
      informacoes_parque: "id",
      imagens: "id,trilha_id,ponto_interesse_id",
      metadata: "chave"
    });

    this.version(2).stores({
      trilhas: "id",
      pontos_interesse: "id,trilha_id",
      ramais: "id",
      informacoes_parque: "id",
      imagens: "id,trilha_id,ponto_interesse_id",
      metadata: "chave"
    });

    this.version(3).stores({
      trilhas: "id",
      pontos_interesse: "id,trilha_id",
      ramais: "id",
      informacoes_parque: "id",
      imagens: "id,trilha_id,ponto_interesse_id",
      metadata: "chave",
      sobre: "id",
      espacos_parque: "id,ordem"
    });

    this.version(4).stores({
      trilhas: "id",
      pontos_interesse: "id,trilha_id",
      ramais: "id",
      informacoes_parque: "id",
      imagens: "id,trilha_id,ponto_interesse_id",
      metadata: "chave",
      sobre: "id",
      espacos_parque: "id,ordem",
      links: "id"
    });
  }
}

export const db = new JuqueriquereDB();