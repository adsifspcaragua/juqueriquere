<h1 align="center">
    <img src="Readme.webp" alt="Banner do Projeto" />
    <img src="src/assets/logo.webp" alt="Logo do Parque" />
</h1>

Repositório do site do **Parque Natural Municipal do Juqueriquerê**, desenvolvido na matéria Projeto de Extensão I, lecionada por **Nelson Alves Pinto** no **IFSP Câmpus Caraguatatuba**.

O site reúne informações para planejar uma visita ao parque, conhecer suas trilhas e pontos de interesse e explorar o mapa interativo.

[Acessar o site](https://juqueriquere.vercel.app)

## Funcionalidades

- **Trilhas e pontos de interesse:** páginas com informações, imagens e conteúdo sobre os atrativos do parque.
- **Mapa interativo:** navegue pelas trilhas e pontos. A seleção no mapa e o carrossel de trilhas permanecem sincronizados.
- **QR Codes:** acesso a informações dos locais e espécies por QR Code, com suporte à leitura pela câmera do dispositivo.
- **Área administrativa:** gerenciamento de trilhas, pontos e informações do parque. O banner da página inicial que exibe a imagem atual, pode ser substituído e recortado.
- **PWA e uso offline:** o aplicativo pode ser instalado. Na abertura e ao recuperar a conexão, os textos públicos de trilhas, pontos e informações do parque são sincronizados para o IndexedDB; os links do rodapé também são armazenados localmente. Essa sincronização de conteúdo não baixa arquivos de imagem. A disponibilidade offline depende de o aplicativo e os dados terem sido carregados/cacheados antes.

## Tecnologias

- React 19, TypeScript e Vite
- Rotas geradas a partir de `src/pages` com `vite-plugin-pages`
- Supabase para autenticação, banco de dados e armazenamento de imagens
- Dexie para cache local com IndexedDB
- Leaflet e React Leaflet para o mapa
- `vite-plugin-pwa` e Workbox para os recursos de PWA e cache
- `html5-qrcode` para leitura de QR Codes e `qrcode` para geração
- Framer Motion para animações

## Executar localmente

### Requisitos

- Node.js e npm
- Um projeto Supabase configurado para a aplicação

### 1. Clonar e instalar

```bash
git clone https://github.com/adsifspcaragua/juqueriquere
cd juqueriquere
npm install
```

### 2. Configurar o Supabase

Crie um arquivo `.env` na raiz do projeto e defina as credenciais públicas do projeto Supabase:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

Use os valores do seu próprio projeto Supabase. Não coloque chaves `service_role` ou outros segredos em variáveis `VITE_*`, pois elas ficam acessíveis no navegador; não versione o arquivo `.env`.

### 3. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Para permitir acesso a partir de outros dispositivos na mesma rede Wi-Fi:

```bash
npm run dev -- --host
```

Se o dispositivo não conseguir conectar, verifique as regras de firewall da máquina que está executando o servidor.

### 4. Gerar e visualizar a versão de produção

```bash
npm run build
npm run preview
```

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica os tipos TypeScript e gera a versão de produção em `dist/` |
| `npm run preview` | Serve localmente a versão gerada |
| `npm run lint` | Executa o ESLint |

## Organização do código

- `src/pages/`: páginas e rotas da aplicação; nomes entre colchetes representam segmentos dinâmicos.
- `src/components/`: componentes reutilizáveis, incluindo mapa, carrosséis e controles da interface.
- `src/lib/`: acesso a serviços, autenticação, sincronização e banco local Dexie.
- `src/utils/`: utilitários compartilhados.

## Equipe do projeto

| Foto | Nome | Posição |
| :---: | :--- | :--- |
| <img src="https://github.com/kauangithub.png" width="40" style="border-radius:50%;"/> | [Kauan Barbosa](https://github.com/kauangithub) | Desenvolvedor |
| <img src="https://github.com/lucashirotsu.png" width="40" style="border-radius:50%;"/> | [Lucas Hirotsu](https://github.com/lucashirotsu) | Desenvolvedor |
| <img src="https://github.com/MRC0sta.png" width="40" style="border-radius:50%;"/> | [Matheus Costa](https://github.com/MRC0sta) | Desenvolvedor |
| <img src="https://github.com/rafaelribeiro398.png" width="40" style="border-radius:50%;"/> | [Rafael Ribeiro](https://github.com/rafaelribeiro398) | Desenvolvedor |
| <img src="https://github.com/FatalRestart.png" width="40" style="border-radius:50%;"/> | [Ygor Prado](https://github.com/FatalRestart) | Desenvolvedor |

## Licença

Este projeto está licenciado sob a Licença Pública Geral GNU v3.0 (GPLv3). Consulte [LICENSE](LICENSE) para mais detalhes.
