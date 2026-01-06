# Tutorial Completo: Construindo um Sistema de Microservicos do Zero

## Introducao

Este tutorial foi criado para desenvolvedores iniciantes que desejam aprender a construir um sistema de microservicos completo. Vamos explicar cada conceito, cada decisao e cada linha de codigo de forma didatica.

**O que voce vai aprender:**
- O que sao microservicos e por que usa-los
- Como criar APIs REST com NestJS
- Como usar mensageria com Apache Kafka
- Como containerizar aplicacoes com Docker
- Como orquestrar containers com Kubernetes
- Boas praticas de arquitetura de software

---

## Indice

1. [Conceitos Fundamentais](#1-conceitos-fundamentais)
2. [Configuracao do Ambiente](#2-configuracao-do-ambiente)
3. [Arquitetura do Projeto](#3-arquitetura-do-projeto)
4. [Criando a Infraestrutura](#4-criando-a-infraestrutura)
5. [Auth Service - Servico de Autenticacao](#5-auth-service---servico-de-autenticacao)
6. [Orders Service - Servico de Pedidos](#6-orders-service---servico-de-pedidos)
7. [Notifications Service - Servico de Notificacoes](#7-notifications-service---servico-de-notificacoes)
8. [API Gateway - Porta de Entrada](#8-api-gateway---porta-de-entrada)
9. [Frontend React](#9-frontend-react)
10. [Docker e Docker Compose](#10-docker-e-docker-compose)
11. [Kubernetes](#11-kubernetes)
12. [Regras de Negocio](#12-regras-de-negocio)
13. [Fluxos do Sistema](#13-fluxos-do-sistema)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Conceitos Fundamentais

### 1.1 O que sao Microservicos?

**Arquitetura Monolitica (tradicional):**
```
┌─────────────────────────────────────┐
│         APLICACAO UNICA             │
│  ┌─────────┐ ┌─────────┐ ┌───────┐  │
│  │ Usuarios│ │ Pedidos │ │Pagtos │  │
│  └─────────┘ └─────────┘ └───────┘  │
│         Um unico banco de dados     │
└─────────────────────────────────────┘
```

**Problemas do monolito:**
- Se uma parte falha, tudo falha
- Dificil escalar partes especificas
- Deploy de qualquer mudanca requer deploy de tudo
- Equipes grandes trabalhando no mesmo codigo

**Arquitetura de Microservicos:**
```
┌───────────┐   ┌───────────┐   ┌───────────┐
│ Usuarios  │   │  Pedidos  │   │ Pagamentos│
│  Service  │   │  Service  │   │  Service  │
│    BD 1   │   │    BD 2   │   │    BD 3   │
└───────────┘   └───────────┘   └───────────┘
      │               │               │
      └───────────────┼───────────────┘
                      │
              ┌───────────────┐
              │  Mensageria   │
              │   (Kafka)     │
              └───────────────┘
```

**Vantagens:**
- Cada servico pode escalar independentemente
- Falha isolada (se um cai, os outros continuam)
- Times podem trabalhar em servicos diferentes
- Liberdade de escolher tecnologias por servico

### 1.2 Comunicacao entre Microservicos

Existem duas formas principais:

**1. Sincrona (HTTP/REST):**
```
Cliente ──HTTP──> Servico A ──HTTP──> Servico B
         <──────            <──────
         resposta           resposta
```
- O cliente ESPERA a resposta
- Usado quando precisamos da resposta imediatamente
- Exemplo: Login, buscar dados do usuario

**2. Assincrona (Mensageria/Kafka):**
```
Servico A ──publica──> KAFKA ──consome──> Servico B
                         │
                         └──consome──> Servico C
```
- O servico A NAO espera resposta
- A mensagem fica na fila ate ser processada
- Usado para eventos que nao precisam resposta imediata
- Exemplo: Enviar email, criar notificacao

### 1.3 O que e Apache Kafka?

Kafka e um sistema de mensageria distribuido. Pense nele como um "correio" entre servicos.

**Conceitos do Kafka:**
- **Topic (Topico)**: Uma "caixa de correio" para um tipo de mensagem
- **Producer (Produtor)**: Quem envia mensagens para o topico
- **Consumer (Consumidor)**: Quem le mensagens do topico
- **Broker**: Servidor Kafka que armazena as mensagens

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Producer   │────>│    Topic     │────>│   Consumer   │
│(Orders Svc)  │     │order.created │     │(Notif. Svc)  │
└──────────────┘     └──────────────┘     └──────────────┘
```

### 1.4 O que e um API Gateway?

E o ponto unico de entrada para todos os microservicos.

```
                    ┌─────────────────┐
Cliente ──────────> │   API GATEWAY   │
                    │  - Autenticacao │
                    │  - Rate Limit   │
                    │  - Roteamento   │
                    └────────┬────────┘
                             │
         ┌───────────────────┼───────────────────┐
         v                   v                   v
    ┌─────────┐        ┌─────────┐        ┌─────────┐
    │ Auth    │        │ Orders  │        │ Notif.  │
    │ Service │        │ Service │        │ Service │
    └─────────┘        └─────────┘        └─────────┘
```

**Responsabilidades:**
- Validar tokens JWT
- Rotear requisicoes para o servico correto
- Limitar quantidade de requisicoes (rate limiting)
- Agregar respostas de multiplos servicos

### 1.5 Autenticacao com JWT

JWT (JSON Web Token) e uma forma segura de transmitir informacoes entre partes.

**Estrutura do JWT:**
```
header.payload.signature

eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U
```

**Fluxo de autenticacao:**
```
1. Usuario faz login com email/senha
2. Servidor valida e retorna Access Token + Refresh Token
3. Cliente envia Access Token em cada requisicao
4. Servidor valida o token e processa a requisicao
5. Quando Access Token expira, usa Refresh Token para renovar
```

---

## 2. Configuracao do Ambiente

### 2.1 Pre-requisitos

Instale as seguintes ferramentas:

**1. Node.js (versao 18 ou superior)**
- Download: https://nodejs.org/
- Verificar: `node --version`

**2. Docker Desktop**
- Download: https://www.docker.com/products/docker-desktop
- Verificar: `docker --version`

**3. Git**
- Download: https://git-scm.com/
- Verificar: `git --version`

**4. VS Code (recomendado)**
- Download: https://code.visualstudio.com/
- Extensoes recomendadas:
  - ESLint
  - Prettier
  - Prisma
  - Docker

### 2.2 Estrutura de Pastas

Crie a estrutura base do projeto:

```bash
mkdir microservicosarquitetura
cd microservicosarquitetura

# Criar estrutura de pastas
mkdir -p services/auth-service
mkdir -p services/orders-service
mkdir -p services/notifications-service
mkdir -p services/api-gateway
mkdir -p frontend
mkdir -p infrastructure/docker
mkdir -p infrastructure/kubernetes
mkdir -p shared/types
mkdir -p docs
```

---

## 3. Arquitetura do Projeto

### 3.1 Visao Geral

```
┌─────────────────────────────────────────────────────────────────┐
│                       FRONTEND (React)                          │
│                     http://localhost:3000                       │
│  - Interface do usuario                                         │
│  - Consome API via API Gateway                                  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API GATEWAY (NestJS)                         │
│                     http://localhost:3001                       │
│  - Ponto unico de entrada                                       │
│  - Valida tokens JWT                                            │
│  - Roteia para microservicos                                    │
│  - Rate limiting                                                │
└─────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐       ┌───────────────┐       ┌───────────────┐
│  AUTH SERVICE │       │ORDERS SERVICE │       │ NOTIFICATIONS │
│    :3002      │       │     :3003     │       │     :3004     │
├───────────────┤       ├───────────────┤       ├───────────────┤
│ - Registro    │       │ - CRUD pedidos│       │ - Listar      │
│ - Login       │       │ - Status      │       │ - Marcar lida │
│ - JWT tokens  │       │ - Itens       │       │ - Consumir    │
│ - Perfil      │       │               │       │   eventos     │
├───────────────┤       ├───────────────┤       ├───────────────┤
│  PostgreSQL   │       │  PostgreSQL   │       │    Redis      │
│   auth_db     │       │   orders_db   │       │   (cache)     │
└───────────────┘       └───────────────┘       └───────────────┘
        │                       │                       ▲
        │                       │                       │
        ▼                       ▼                       │
┌─────────────────────────────────────────────────────────────────┐
│                        APACHE KAFKA                             │
│                     http://localhost:9092                       │
│  Topicos:                                                       │
│  - user.registered  (auth -> notifications)                     │
│  - order.created    (orders -> notifications)                   │
│  - order.updated    (orders -> notifications)                   │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Tecnologias Utilizadas

| Camada | Tecnologia | Motivo |
|--------|------------|--------|
| Frontend | React + Vite | Rapido, moderno, grande comunidade |
| Backend | NestJS | Framework robusto, TypeScript nativo, modular |
| Banco de Dados | PostgreSQL | Robusto, ACID, suporte a JSON |
| Cache | Redis | Ultra rapido, perfeito para sessoes |
| Mensageria | Apache Kafka | Escalavel, duravel, ordenado |
| Containers | Docker | Padrao de mercado, portabilidade |
| Orquestracao | Kubernetes | Auto-scaling, auto-healing |

### 3.3 Portas dos Servicos

| Servico | Porta | Descricao |
|---------|-------|-----------|
| Frontend | 3000 | Interface React |
| API Gateway | 3001 | Ponto de entrada |
| Auth Service | 3002 | Autenticacao |
| Orders Service | 3003 | Pedidos |
| Notifications Service | 3004 | Notificacoes |
| PostgreSQL | 5432 | Banco de dados |
| Redis | 6379 | Cache |
| Kafka | 9092 | Mensageria |
| Kafka UI | 8080 | Interface Kafka |
| Zookeeper | 2181 | Coordenador Kafka |

---

## 4. Criando a Infraestrutura

### 4.1 Docker Compose

O Docker Compose orquestra todos os containers. Crie o arquivo `docker-compose.yml` na raiz:

```yaml
version: '3.8'

services:
  # ============================================
  # INFRAESTRUTURA
  # ============================================

  # Zookeeper - Coordenador do Kafka
  # O Kafka precisa do Zookeeper para gerenciar o cluster
  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    container_name: zookeeper
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181      # Porta de comunicacao
      ZOOKEEPER_TICK_TIME: 2000        # Intervalo de heartbeat
    ports:
      - "2181:2181"
    networks:
      - microservices-network
    healthcheck:
      test: ["CMD", "nc", "-z", "localhost", "2181"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Kafka - Sistema de Mensageria
  kafka:
    image: confluentinc/cp-kafka:7.5.0
    container_name: kafka
    depends_on:
      zookeeper:
        condition: service_healthy    # Espera Zookeeper estar saudavel
    ports:
      - "9092:9092"                    # Porta externa (host)
      - "29092:29092"                  # Porta interna (containers)
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      # Listeners: como o Kafka escuta conexoes
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:29092,PLAINTEXT_HOST://localhost:9092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: "true"  # Cria topicos automaticamente
    networks:
      - microservices-network

  # Kafka UI - Interface visual para gerenciar Kafka
  kafka-ui:
    image: provectuslabs/kafka-ui:latest
    container_name: kafka-ui
    depends_on:
      - kafka
    ports:
      - "8080:8080"
    environment:
      KAFKA_CLUSTERS_0_NAME: local
      KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: kafka:29092
    networks:
      - microservices-network

  # PostgreSQL - Banco de dados relacional
  postgres:
    image: postgres:15-alpine
    container_name: postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres123
      POSTGRES_MULTIPLE_DATABASES: auth_db,orders_db  # Cria 2 bancos
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data    # Persistencia
      - ./infrastructure/docker/postgres-init:/docker-entrypoint-initdb.d
    networks:
      - microservices-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis - Cache em memoria
  redis:
    image: redis:7-alpine
    container_name: redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - microservices-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

# Rede compartilhada entre todos os containers
networks:
  microservices-network:
    driver: bridge

# Volumes para persistencia de dados
volumes:
  postgres_data:
  redis_data:
```

### 4.2 Script de Inicializacao do PostgreSQL

Crie `infrastructure/docker/postgres-init/init-databases.sh`:

```bash
#!/bin/bash
# Este script cria os bancos de dados necessarios

set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE auth_db;
    CREATE DATABASE orders_db;
    GRANT ALL PRIVILEGES ON DATABASE auth_db TO postgres;
    GRANT ALL PRIVILEGES ON DATABASE orders_db TO postgres;
EOSQL
```

### 4.3 Iniciando a Infraestrutura

```bash
# Subir todos os containers
docker-compose up -d

# Verificar se estao rodando
docker ps

# Ver logs
docker-compose logs -f kafka

# Acessar Kafka UI
# Abra: http://localhost:8080
```

---

## 5. Auth Service - Servico de Autenticacao

### 5.1 Criando o Projeto NestJS

```bash
cd services/auth-service

# Criar projeto NestJS
npx @nestjs/cli new . --skip-git --package-manager npm

# Instalar dependencias
npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
npm install @prisma/client bcryptjs class-validator class-transformer
npm install @nestjs/microservices kafkajs
npm install -D prisma @types/bcryptjs @types/passport-jwt
```

### 5.2 Estrutura do Auth Service

```
auth-service/
├── src/
│   ├── auth/                    # Modulo de autenticacao
│   │   ├── auth.module.ts       # Configuracao do modulo
│   │   ├── auth.controller.ts   # Endpoints REST
│   │   ├── auth.service.ts      # Logica de negocio
│   │   ├── dto/                 # Data Transfer Objects
│   │   │   ├── register.dto.ts
│   │   │   └── login.dto.ts
│   │   └── strategies/          # Estrategias de autenticacao
│   │       └── jwt.strategy.ts
│   ├── users/                   # Modulo de usuarios
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   └── users.service.ts
│   ├── prisma/                  # Modulo do Prisma (banco)
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── kafka/                   # Modulo do Kafka
│   │   ├── kafka.module.ts
│   │   └── kafka.service.ts
│   ├── health/                  # Health check
│   │   └── health.controller.ts
│   ├── app.module.ts            # Modulo principal
│   └── main.ts                  # Ponto de entrada
├── prisma/
│   └── schema.prisma            # Schema do banco
├── .env                         # Variaveis de ambiente
└── package.json
```

### 5.3 Schema do Prisma (Banco de Dados)

Crie `prisma/schema.prisma`:

```prisma
// Configuracao do Prisma
generator client {
  provider = "prisma-client-js"
}

// Conexao com PostgreSQL
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Modelo de Usuario
model User {
  id           String   @id @default(uuid())  // ID unico
  email        String   @unique               // Email unico
  password     String                         // Senha (hash)
  name         String                         // Nome
  refreshToken String?                        // Token de refresh
  createdAt    DateTime @default(now())       // Data criacao
  updatedAt    DateTime @updatedAt            // Data atualizacao

  @@map("users")  // Nome da tabela no banco
}
```

### 5.4 DTOs (Data Transfer Objects)

DTOs definem o formato dos dados que a API recebe.

Crie `src/auth/dto/register.dto.ts`:

```typescript
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

// DTO para registro de usuario
export class RegisterDto {
  @IsString()
  @MinLength(2, { message: 'Nome deve ter no minimo 2 caracteres' })
  @MaxLength(100)
  name: string;

  @IsEmail({}, { message: 'Email invalido' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Senha deve ter no minimo 6 caracteres' })
  password: string;
}
```

Crie `src/auth/dto/login.dto.ts`:

```typescript
import { IsEmail, IsString, MinLength } from 'class-validator';

// DTO para login
export class LoginDto {
  @IsEmail({}, { message: 'Email invalido' })
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}
```

### 5.5 Auth Service (Logica de Negocio)

Crie `src/auth/auth.service.ts`:

```typescript
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../kafka/kafka.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private kafkaService: KafkaService,
  ) {}

  // ==========================================
  // REGISTRO DE USUARIO
  // ==========================================
  async register(dto: RegisterDto) {
    // 1. Verificar se email ja existe
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email ja cadastrado');
    }

    // 2. Criptografar a senha (NUNCA salvar senha em texto puro!)
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // 3. Criar usuario no banco
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password: hashedPassword,
      },
    });

    // 4. Gerar tokens JWT
    const tokens = await this.generateTokens(user.id, user.email);

    // 5. Salvar refresh token no banco
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    // 6. Publicar evento no Kafka (assincrono)
    await this.kafkaService.emit('user.registered', {
      userId: user.id,
      email: user.email,
      name: user.name,
      timestamp: new Date().toISOString(),
    });

    // 7. Retornar usuario (sem senha) e tokens
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
      ...tokens,
    };
  }

  // ==========================================
  // LOGIN
  // ==========================================
  async login(dto: LoginDto) {
    // 1. Buscar usuario pelo email
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais invalidas');
    }

    // 2. Verificar senha
    const passwordValid = await bcrypt.compare(dto.password, user.password);

    if (!passwordValid) {
      throw new UnauthorizedException('Credenciais invalidas');
    }

    // 3. Gerar novos tokens
    const tokens = await this.generateTokens(user.id, user.email);

    // 4. Atualizar refresh token no banco
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      ...tokens,
    };
  }

  // ==========================================
  // GERAR TOKENS JWT
  // ==========================================
  private async generateTokens(userId: string, email: string) {
    // Payload que vai dentro do token
    const payload = { sub: userId, email };

    // Access Token - curta duracao (15 minutos)
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: '15m',
    });

    // Refresh Token - longa duracao (7 dias)
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });

    return { accessToken, refreshToken };
  }

  // ==========================================
  // ATUALIZAR REFRESH TOKEN NO BANCO
  // ==========================================
  private async updateRefreshToken(userId: string, refreshToken: string) {
    // Hash do refresh token para seguranca
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashedRefreshToken },
    });
  }

  // ==========================================
  // LOGOUT
  // ==========================================
  async logout(userId: string) {
    // Remove o refresh token do banco
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: 'Logout realizado com sucesso' };
  }

  // ==========================================
  // BUSCAR PERFIL DO USUARIO
  // ==========================================
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        // NAO retorna password e refreshToken
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario nao encontrado');
    }

    return user;
  }
}
```

### 5.6 Auth Controller (Endpoints)

Crie `src/auth/auth.controller.ts`:

```typescript
import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // POST /auth/register
  // Registra um novo usuario
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // POST /auth/login
  // Autentica usuario e retorna tokens
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // POST /auth/logout
  // Invalida o refresh token (requer autenticacao)
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Request() req) {
    return this.authService.logout(req.user.sub);
  }

  // GET /auth/me
  // Retorna dados do usuario autenticado
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Request() req) {
    return this.authService.getProfile(req.user.sub);
  }
}
```

### 5.7 Configuracao das Variaveis de Ambiente

Crie `.env`:

```env
NODE_ENV=development
PORT=3002

# Banco de dados
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/auth_db?schema=public

# JWT
JWT_SECRET=sua-chave-secreta-aqui-minimo-32-caracteres
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=sua-outra-chave-secreta-para-refresh
JWT_REFRESH_EXPIRES_IN=7d

# Kafka
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=auth-service
```

### 5.8 Executando o Auth Service

```bash
# Gerar cliente Prisma
npx prisma generate

# Criar tabelas no banco
npx prisma migrate dev --name init

# Iniciar em modo desenvolvimento
npm run start:dev
```

---

## 6. Orders Service - Servico de Pedidos

### 6.1 Criando o Projeto

```bash
cd services/orders-service
npx @nestjs/cli new . --skip-git --package-manager npm

npm install @nestjs/config @prisma/client class-validator class-transformer
npm install @nestjs/microservices kafkajs
npm install -D prisma
```

### 6.2 Schema do Prisma

Crie `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Status possiveis do pedido
enum OrderStatus {
  PENDING      // Aguardando processamento
  CONFIRMED    // Confirmado
  PREPARING    // Em preparacao
  SHIPPED      // Enviado
  DELIVERED    // Entregue
  CANCELLED    // Cancelado
}

// Modelo de Pedido
model Order {
  id              String      @id @default(uuid())
  userId          String                          // ID do usuario (do auth-service)
  status          OrderStatus @default(PENDING)
  totalAmount     Decimal     @db.Decimal(10, 2)  // Total do pedido
  shippingAddress String                          // Endereco de entrega
  items           OrderItem[]                     // Itens do pedido
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  @@index([userId])  // Indice para busca por usuario
  @@index([status])  // Indice para busca por status
  @@map("orders")
}

// Modelo de Item do Pedido
model OrderItem {
  id          String  @id @default(uuid())
  orderId     String
  order       Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productName String                          // Nome do produto
  quantity    Int                             // Quantidade
  unitPrice   Decimal @db.Decimal(10, 2)      // Preco unitario

  @@map("order_items")
}
```

### 6.3 DTOs do Orders Service

Crie `src/orders/dto/create-order.dto.ts`:

```typescript
import {
  IsString,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

// DTO para item do pedido
class OrderItemDto {
  @IsString()
  productName: string;

  @IsNumber()
  @Min(1, { message: 'Quantidade minima e 1' })
  quantity: number;

  @IsNumber()
  @Min(0.01, { message: 'Preco deve ser maior que zero' })
  unitPrice: number;
}

// DTO para criacao de pedido
export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Pedido deve ter pelo menos 1 item' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsString()
  shippingAddress: string;
}
```

### 6.4 Orders Service (Logica de Negocio)

Crie `src/orders/orders.service.ts`:

```typescript
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../kafka/kafka.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private kafkaService: KafkaService,
  ) {}

  // ==========================================
  // CRIAR PEDIDO
  // ==========================================
  async create(userId: string, dto: CreateOrderDto) {
    // 1. Calcular total do pedido
    const totalAmount = dto.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );

    // 2. Criar pedido com itens (transacao atomica)
    const order = await this.prisma.order.create({
      data: {
        userId,
        totalAmount,
        shippingAddress: dto.shippingAddress,
        items: {
          create: dto.items.map((item) => ({
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        },
      },
      include: {
        items: true,  // Inclui os itens na resposta
      },
    });

    // 3. Publicar evento no Kafka
    await this.kafkaService.emit('order.created', {
      orderId: order.id,
      userId: order.userId,
      status: order.status,
      totalAmount: order.totalAmount,
      itemsCount: order.items.length,
      timestamp: new Date().toISOString(),
    });

    return order;
  }

  // ==========================================
  // LISTAR PEDIDOS DO USUARIO
  // ==========================================
  async findAllByUser(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ==========================================
  // BUSCAR PEDIDO POR ID
  // ==========================================
  async findOne(id: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Pedido nao encontrado');
    }

    return order;
  }

  // ==========================================
  // ATUALIZAR STATUS DO PEDIDO
  // ==========================================
  async updateStatus(id: string, userId: string, newStatus: OrderStatus) {
    // 1. Buscar pedido atual
    const order = await this.findOne(id, userId);

    // 2. Validar transicao de status
    this.validateStatusTransition(order.status, newStatus);

    // 3. Atualizar status
    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: { status: newStatus },
      include: { items: true },
    });

    // 4. Publicar evento no Kafka
    await this.kafkaService.emit('order.updated', {
      orderId: updatedOrder.id,
      userId: updatedOrder.userId,
      previousStatus: order.status,
      newStatus: updatedOrder.status,
      timestamp: new Date().toISOString(),
    });

    return updatedOrder;
  }

  // ==========================================
  // VALIDAR TRANSICAO DE STATUS
  // ==========================================
  private validateStatusTransition(
    currentStatus: OrderStatus,
    newStatus: OrderStatus,
  ) {
    // Mapa de transicoes validas
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['SHIPPED', 'CANCELLED'],
      SHIPPED: ['DELIVERED'],
      DELIVERED: [],  // Status final, nao pode mudar
      CANCELLED: [],  // Status final, nao pode mudar
    };

    const allowedTransitions = validTransitions[currentStatus];

    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestException(
        `Nao e possivel mudar status de ${currentStatus} para ${newStatus}`,
      );
    }
  }

  // ==========================================
  // CANCELAR PEDIDO
  // ==========================================
  async cancel(id: string, userId: string) {
    return this.updateStatus(id, userId, OrderStatus.CANCELLED);
  }
}
```

### 6.5 Regras de Negocio do Orders Service

```
REGRAS DE STATUS DO PEDIDO:

┌─────────┐
│ PENDING │ (Inicial)
└────┬────┘
     │
     ├──────────────────────────────┐
     ▼                              ▼
┌───────────┐                 ┌───────────┐
│ CONFIRMED │                 │ CANCELLED │ (Final)
└─────┬─────┘                 └───────────┘
      │                             ▲
      ▼                             │
┌───────────┐                       │
│ PREPARING │───────────────────────┤
└─────┬─────┘                       │
      │                             │
      ▼                             │
┌───────────┐                       │
│  SHIPPED  │───────────────────────┘
└─────┬─────┘
      │
      ▼
┌───────────┐
│ DELIVERED │ (Final)
└───────────┘

TRANSICOES VALIDAS:
- PENDING → CONFIRMED ou CANCELLED
- CONFIRMED → PREPARING ou CANCELLED
- PREPARING → SHIPPED ou CANCELLED
- SHIPPED → DELIVERED
- DELIVERED → (nenhuma - final)
- CANCELLED → (nenhuma - final)
```

---

## 7. Notifications Service - Servico de Notificacoes

### 7.1 Criando o Projeto

```bash
cd services/notifications-service
npx @nestjs/cli new . --skip-git --package-manager npm

npm install @nestjs/config @nestjs/microservices kafkajs ioredis
npm install class-validator class-transformer uuid
npm install -D @types/uuid
```

### 7.2 Estrutura do Notifications Service

Este servico e diferente: ele CONSOME eventos do Kafka ao inves de receber requisicoes HTTP.

```
notifications-service/
├── src/
│   ├── notifications/
│   │   ├── notifications.module.ts
│   │   ├── notifications.controller.ts  # Endpoints HTTP
│   │   └── notifications.service.ts     # Logica de negocio
│   ├── kafka/
│   │   └── kafka-consumer.controller.ts # Consumidor Kafka
│   ├── redis/
│   │   └── redis.module.ts              # Conexao Redis
│   ├── app.module.ts
│   └── main.ts
└── package.json
```

### 7.3 Consumidor Kafka

Crie `src/kafka/kafka-consumer.controller.ts`:

```typescript
import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from '../notifications/notifications.service';

@Controller()
export class KafkaConsumerController {
  constructor(private notificationsService: NotificationsService) {}

  // ==========================================
  // CONSUMIR EVENTO: PEDIDO CRIADO
  // ==========================================
  @EventPattern('order.created')
  async handleOrderCreated(@Payload() data: any) {
    console.log('Evento recebido: order.created', data);

    await this.notificationsService.create({
      userId: data.userId,
      type: 'ORDER_CREATED',
      title: 'Pedido Criado!',
      message: `Seu pedido #${data.orderId.slice(0, 8)} foi criado com sucesso!`,
      metadata: {
        orderId: data.orderId,
        totalAmount: data.totalAmount,
      },
    });
  }

  // ==========================================
  // CONSUMIR EVENTO: STATUS DO PEDIDO ATUALIZADO
  // ==========================================
  @EventPattern('order.updated')
  async handleOrderUpdated(@Payload() data: any) {
    console.log('Evento recebido: order.updated', data);

    const statusMessages = {
      CONFIRMED: 'foi confirmado',
      PREPARING: 'esta sendo preparado',
      SHIPPED: 'foi enviado',
      DELIVERED: 'foi entregue',
      CANCELLED: 'foi cancelado',
    };

    const message = statusMessages[data.newStatus] || 'foi atualizado';

    await this.notificationsService.create({
      userId: data.userId,
      type: 'ORDER_UPDATED',
      title: 'Pedido Atualizado',
      message: `Seu pedido #${data.orderId.slice(0, 8)} ${message}!`,
      metadata: {
        orderId: data.orderId,
        previousStatus: data.previousStatus,
        newStatus: data.newStatus,
      },
    });
  }

  // ==========================================
  // CONSUMIR EVENTO: USUARIO REGISTRADO
  // ==========================================
  @EventPattern('user.registered')
  async handleUserRegistered(@Payload() data: any) {
    console.log('Evento recebido: user.registered', data);

    await this.notificationsService.create({
      userId: data.userId,
      type: 'WELCOME',
      title: 'Bem-vindo!',
      message: `Ola ${data.name}! Sua conta foi criada com sucesso.`,
      metadata: {
        email: data.email,
      },
    });
  }
}
```

### 7.4 Notifications Service (Armazenamento no Redis)

Crie `src/notifications/notifications.service.ts`:

```typescript
import { Injectable, Inject } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

interface CreateNotificationDto {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
}

interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  read: boolean;
  createdAt: string;
}

@Injectable()
export class NotificationsService {
  constructor(@Inject(REDIS_CLIENT) private redis: Redis) {}

  // ==========================================
  // CRIAR NOTIFICACAO
  // ==========================================
  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notification: Notification = {
      id: uuidv4(),
      userId: dto.userId,
      type: dto.type,
      title: dto.title,
      message: dto.message,
      metadata: dto.metadata || {},
      read: false,
      createdAt: new Date().toISOString(),
    };

    // Chave no Redis: notifications:{userId}
    const key = `notifications:${dto.userId}`;

    // Adiciona no inicio da lista (mais recente primeiro)
    await this.redis.lpush(key, JSON.stringify(notification));

    // Mantem apenas as ultimas 100 notificacoes
    await this.redis.ltrim(key, 0, 99);

    // Define expiracao de 30 dias
    await this.redis.expire(key, 60 * 60 * 24 * 30);

    return notification;
  }

  // ==========================================
  // LISTAR NOTIFICACOES DO USUARIO
  // ==========================================
  async findAllByUser(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Notification[]; total: number }> {
    const key = `notifications:${userId}`;
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    // Busca notificacoes paginadas
    const notifications = await this.redis.lrange(key, start, end);
    const total = await this.redis.llen(key);

    return {
      data: notifications.map((n) => JSON.parse(n)),
      total,
    };
  }

  // ==========================================
  // CONTAR NOTIFICACOES NAO LIDAS
  // ==========================================
  async getUnreadCount(userId: string): Promise<number> {
    const key = `notifications:${userId}`;
    const notifications = await this.redis.lrange(key, 0, -1);

    return notifications.filter((n) => !JSON.parse(n).read).length;
  }

  // ==========================================
  // MARCAR COMO LIDA
  // ==========================================
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const key = `notifications:${userId}`;
    const notifications = await this.redis.lrange(key, 0, -1);

    const updatedNotifications = notifications.map((n) => {
      const notification = JSON.parse(n);
      if (notification.id === notificationId) {
        notification.read = true;
      }
      return JSON.stringify(notification);
    });

    // Substitui toda a lista (transacao atomica)
    await this.redis.del(key);
    if (updatedNotifications.length > 0) {
      await this.redis.rpush(key, ...updatedNotifications);
    }
  }

  // ==========================================
  // MARCAR TODAS COMO LIDAS
  // ==========================================
  async markAllAsRead(userId: string): Promise<void> {
    const key = `notifications:${userId}`;
    const notifications = await this.redis.lrange(key, 0, -1);

    const updatedNotifications = notifications.map((n) => {
      const notification = JSON.parse(n);
      notification.read = true;
      return JSON.stringify(notification);
    });

    await this.redis.del(key);
    if (updatedNotifications.length > 0) {
      await this.redis.rpush(key, ...updatedNotifications);
    }
  }
}
```

---

## 8. API Gateway - Porta de Entrada

### 8.1 Responsabilidades do Gateway

1. **Roteamento**: Direciona requisicoes para o servico correto
2. **Autenticacao**: Valida tokens JWT
3. **Rate Limiting**: Limita quantidade de requisicoes
4. **Agregacao**: Pode combinar respostas de multiplos servicos

### 8.2 Proxy Service

Crie `src/proxy/proxy.service.ts`:

```typescript
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { Method } from 'axios';

@Injectable()
export class ProxyService {
  private readonly serviceUrls: Record<string, string>;

  constructor(private configService: ConfigService) {
    // URLs dos microservicos
    this.serviceUrls = {
      auth: this.configService.get('AUTH_SERVICE_URL') || 'http://localhost:3002',
      orders: this.configService.get('ORDERS_SERVICE_URL') || 'http://localhost:3003',
      notifications: this.configService.get('NOTIFICATIONS_SERVICE_URL') || 'http://localhost:3004',
    };
  }

  // ==========================================
  // ENCAMINHAR REQUISICAO PARA MICROSERVICO
  // ==========================================
  async forward(
    service: 'auth' | 'orders' | 'notifications',
    method: Method,
    path: string,
    data?: any,
    options?: { userId?: string; headers?: Record<string, string> },
  ): Promise<any> {
    const baseUrl = this.serviceUrls[service];
    const url = `${baseUrl}${path}`;

    try {
      const response = await axios({
        method,
        url,
        data,
        headers: {
          'Content-Type': 'application/json',
          // Passa o ID do usuario autenticado para o microservico
          ...(options?.userId && { 'x-user-id': options.userId }),
          ...options?.headers,
        },
        timeout: 10000, // 10 segundos timeout
      });

      return response.data;
    } catch (error: any) {
      // Propaga erros do microservico
      if (error.response) {
        throw new HttpException(
          error.response.data?.message || 'Erro no servico',
          error.response.status,
        );
      }
      // Servico indisponivel
      if (error.code === 'ECONNREFUSED') {
        throw new HttpException(
          `Servico ${service} indisponivel`,
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw new HttpException(
        'Erro interno do gateway',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
```

### 8.3 JWT Guard

Crie `src/auth/guards/jwt-auth.guard.ts`:

```typescript
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('Token nao fornecido');
    }

    try {
      // Verifica e decodifica o token
      const payload = await this.jwtService.verifyAsync(token);
      // Adiciona usuario na requisicao
      (request as any).user = payload;
    } catch {
      throw new UnauthorizedException('Token invalido');
    }

    return true;
  }

  // Extrai token do header Authorization: Bearer <token>
  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
```

---

## 9. Frontend React

### 9.1 Estrutura do Frontend

```
frontend/
├── src/
│   ├── components/       # Componentes reutilizaveis
│   ├── pages/           # Paginas da aplicacao
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Orders.tsx
│   │   └── Notifications.tsx
│   ├── lib/
│   │   └── api.ts       # Cliente HTTP (axios)
│   ├── store/
│   │   └── authStore.ts # Estado global (Zustand)
│   ├── App.tsx
│   └── main.tsx
└── package.json
```

### 9.2 Cliente API

Crie `src/lib/api.ts`:

```typescript
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// URL base da API
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Instancia do axios configurada
export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: adiciona token em todas as requisicoes
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: trata erros de autenticacao
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expirado ou invalido - faz logout
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

// ==========================================
// API DE AUTENTICACAO
// ==========================================
export const authApi = {
  register: async (data: { email: string; password: string; name: string }) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// ==========================================
// API DE PEDIDOS
// ==========================================
export const ordersApi = {
  create: async (data: {
    items: { productName: string; quantity: number; unitPrice: number }[];
    shippingAddress: string;
  }) => {
    const response = await api.post('/orders', data);
    return response.data;
  },

  getAll: async (page = 1, limit = 10) => {
    const response = await api.get(`/orders?page=${page}&limit=${limit}`);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  updateStatus: async (id: string, status: string) => {
    const response = await api.patch(`/orders/${id}/status`, { status });
    return response.data;
  },

  cancel: async (id: string) => {
    const response = await api.delete(`/orders/${id}`);
    return response.data;
  },
};

// ==========================================
// API DE NOTIFICACOES
// ==========================================
export const notificationsApi = {
  getAll: async (page = 1, limit = 20) => {
    const response = await api.get(`/notifications?page=${page}&limit=${limit}`);
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread-count');
    return response.data;
  },

  markAsRead: async (id: string) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  },
};
```

### 9.3 Estado Global (Zustand)

Crie `src/store/authStore.ts`:

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: (user, accessToken, refreshToken) =>
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'auth-storage', // Nome no localStorage
    }
  )
);
```

---

## 10. Docker e Docker Compose

### 10.1 Dockerfile para Servicos NestJS

Crie `services/auth-service/Dockerfile`:

```dockerfile
# ==========================================
# ESTAGIO 1: Build
# ==========================================
FROM node:18-alpine AS builder

WORKDIR /app

# Copia arquivos de dependencias
COPY package*.json ./
COPY prisma ./prisma/

# Instala dependencias
RUN npm ci

# Copia codigo fonte
COPY . .

# Gera cliente Prisma e faz build
RUN npx prisma generate
RUN npm run build

# ==========================================
# ESTAGIO 2: Producao
# ==========================================
FROM node:18-alpine AS production

WORKDIR /app

# Copia apenas o necessario do estagio de build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

# Define usuario nao-root (seguranca)
USER node

# Expoe porta
EXPOSE 3002

# Comando de inicializacao
CMD ["node", "dist/main"]
```

### 10.2 Dockerfile para Frontend React

Crie `frontend/Dockerfile`:

```dockerfile
# ==========================================
# ESTAGIO 1: Build
# ==========================================
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ==========================================
# ESTAGIO 2: Servir com Nginx
# ==========================================
FROM nginx:alpine AS production

# Copia arquivos buildados
COPY --from=builder /app/dist /usr/share/nginx/html

# Copia configuracao do Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

---

## 11. Kubernetes

### 11.1 Conceitos Basicos

- **Pod**: Menor unidade, contem 1+ containers
- **Deployment**: Gerencia replicas de Pods
- **Service**: Expoe Pods na rede
- **ConfigMap**: Configuracoes nao-sensiveis
- **Secret**: Configuracoes sensiveis (criptografadas)
- **Ingress**: Roteamento HTTP externo
- **HPA**: Auto-scaling baseado em metricas

### 11.2 Exemplo de Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-service
  namespace: microservices
spec:
  replicas: 2  # 2 instancias para alta disponibilidade
  selector:
    matchLabels:
      app: auth-service
  template:
    metadata:
      labels:
        app: auth-service
    spec:
      containers:
        - name: auth-service
          image: auth-service:latest
          ports:
            - containerPort: 3002
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: db-secrets
                  key: auth-db-url
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "256Mi"
              cpu: "200m"
          livenessProbe:
            httpGet:
              path: /health
              port: 3002
            initialDelaySeconds: 30
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /health
              port: 3002
            initialDelaySeconds: 5
            periodSeconds: 5
```

---

## 12. Regras de Negocio

### 12.1 Autenticacao (Auth Service)

| Regra | Descricao |
|-------|-----------|
| RN-AUTH-01 | Email deve ser unico no sistema |
| RN-AUTH-02 | Senha deve ter no minimo 6 caracteres |
| RN-AUTH-03 | Senha deve ser armazenada com hash bcrypt |
| RN-AUTH-04 | Access Token expira em 15 minutos |
| RN-AUTH-05 | Refresh Token expira em 7 dias |
| RN-AUTH-06 | Logout invalida o Refresh Token |

### 12.2 Pedidos (Orders Service)

| Regra | Descricao |
|-------|-----------|
| RN-ORD-01 | Pedido deve ter pelo menos 1 item |
| RN-ORD-02 | Quantidade minima de item e 1 |
| RN-ORD-03 | Preco unitario deve ser maior que 0 |
| RN-ORD-04 | Total e calculado automaticamente |
| RN-ORD-05 | Status inicial e PENDING |
| RN-ORD-06 | Transicoes de status seguem fluxo definido |
| RN-ORD-07 | DELIVERED e CANCELLED sao status finais |
| RN-ORD-08 | Usuario so ve seus proprios pedidos |

### 12.3 Notificacoes (Notifications Service)

| Regra | Descricao |
|-------|-----------|
| RN-NOT-01 | Notificacoes sao criadas via eventos Kafka |
| RN-NOT-02 | Maximo de 100 notificacoes por usuario |
| RN-NOT-03 | Notificacoes expiram em 30 dias |
| RN-NOT-04 | Usuario so ve suas proprias notificacoes |

---

## 13. Fluxos do Sistema

### 13.1 Fluxo de Registro

```
1. Usuario preenche formulario de registro
2. Frontend envia POST /api/auth/register
3. API Gateway encaminha para Auth Service
4. Auth Service:
   a. Valida dados
   b. Verifica se email ja existe
   c. Criptografa senha com bcrypt
   d. Salva usuario no PostgreSQL
   e. Gera tokens JWT
   f. Publica evento 'user.registered' no Kafka
5. Notifications Service:
   a. Consome evento do Kafka
   b. Cria notificacao de boas-vindas no Redis
6. Auth Service retorna usuario + tokens
7. Frontend salva tokens e redireciona para dashboard
```

### 13.2 Fluxo de Criacao de Pedido

```
1. Usuario autenticado preenche formulario de pedido
2. Frontend envia POST /api/orders com token JWT
3. API Gateway:
   a. Valida token JWT
   b. Extrai userId do token
   c. Encaminha para Orders Service com x-user-id
4. Orders Service:
   a. Valida dados do pedido
   b. Calcula total
   c. Salva pedido + itens no PostgreSQL
   d. Publica evento 'order.created' no Kafka
5. Notifications Service:
   a. Consome evento do Kafka
   b. Cria notificacao "Pedido criado" no Redis
6. Orders Service retorna pedido criado
7. Frontend exibe confirmacao
```

### 13.3 Fluxo de Atualizacao de Status

```
1. Sistema/Admin atualiza status do pedido
2. PATCH /api/orders/:id/status
3. Orders Service:
   a. Busca pedido atual
   b. Valida transicao de status
   c. Atualiza status no PostgreSQL
   d. Publica evento 'order.updated' no Kafka
4. Notifications Service:
   a. Consome evento do Kafka
   b. Cria notificacao com novo status
5. Usuario ve notificacao no frontend
```

---

## 14. Troubleshooting

### 14.1 Problemas Comuns

**Erro: ECONNREFUSED**
```
Causa: Servico nao esta rodando
Solucao: Verifique se todos os containers estao UP
Comando: docker ps
```

**Erro: Token invalido**
```
Causa: Token expirado ou JWT_SECRET diferente entre servicos
Solucao: Verifique se JWT_SECRET e igual no auth-service e api-gateway
```

**Erro: Database connection failed**
```
Causa: PostgreSQL nao esta pronto ou URL incorreta
Solucao:
1. Verifique se postgres esta healthy: docker ps
2. Verifique DATABASE_URL no .env
```

**Erro: Kafka connection timeout**
```
Causa: Kafka ainda iniciando ou endereco incorreto
Solucao:
1. Aguarde Kafka ficar healthy: docker ps
2. Verifique KAFKA_BROKERS no .env
```

### 14.2 Comandos Uteis

```bash
# Ver logs de um servico
docker-compose logs -f auth-service

# Reiniciar um servico
docker-compose restart orders-service

# Acessar banco de dados
docker exec -it postgres psql -U postgres -d auth_db

# Ver topicos do Kafka
docker exec -it kafka kafka-topics --list --bootstrap-server localhost:9092

# Limpar tudo e comecar do zero
docker-compose down -v
docker-compose up -d
```

---

## Conclusao

Parabens! Voce aprendeu a construir um sistema de microservicos completo com:

- **Backend**: NestJS com TypeScript
- **Banco de Dados**: PostgreSQL com Prisma ORM
- **Cache**: Redis para notificacoes
- **Mensageria**: Apache Kafka para eventos
- **Frontend**: React com Vite e TailwindCSS
- **Containers**: Docker e Docker Compose
- **Orquestracao**: Kubernetes (conceitos)

**Proximos passos para estudo:**
1. Implementar testes unitarios e e2e
2. Adicionar monitoramento (Prometheus + Grafana)
3. Implementar tracing distribuido (Jaeger)
4. CI/CD com GitHub Actions
5. Deploy em cloud (AWS, GCP, Azure)

---

*Documentacao criada para o projeto Sistema de Pedidos - Arquitetura de Microservicos*
