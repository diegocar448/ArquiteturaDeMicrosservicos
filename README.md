# Sistema de Pedidos - Arquitetura de Microserviços

Sistema de gestão de pedidos construído com arquitetura de microserviços, utilizando NestJS, React, Kafka, Docker e Kubernetes.

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                        │
│                        http://localhost:3000                    │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (NestJS)                       │
│                        http://localhost:3001                    │
└─────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐       ┌───────────────┐       ┌───────────────┐
│  AUTH SERVICE │       │ ORDERS SERVICE│       │ NOTIFICATIONS │
│    :3002      │       │     :3003     │       │     :3004     │
│  PostgreSQL   │       │  PostgreSQL   │       │    Redis      │
└───────────────┘       └───────────────┘       └───────────────┘
        │                       │                       ▲
        │                       ▼                       │
        │               ┌───────────────┐               │
        └──────────────▶│    KAFKA      │───────────────┘
                        │     :9092     │
                        └───────────────┘
```

## 📁 Estrutura do Projeto

```
microservicosarquitetura/
├── services/
│   ├── auth-service/        # Autenticação e usuários
│   ├── orders-service/      # Gestão de pedidos
│   ├── notifications-service/ # Notificações
│   └── api-gateway/         # Gateway de entrada
├── frontend/                # Aplicação React
├── infrastructure/
│   ├── docker/              # Dockerfiles
│   ├── kubernetes/          # Manifests K8s
│   └── kafka/               # Configurações Kafka
├── shared/
│   ├── types/               # Tipos compartilhados
│   └── utils/               # Utilitários comuns
└── docs/                    # Documentação
```

## 🚀 Quick Start

### Pré-requisitos

- Docker Desktop instalado
- Node.js 18+
- npm ou yarn

### Executando com Docker Compose

```bash
# Subir toda a infraestrutura
docker-compose up -d

# Ver logs de todos os serviços
docker-compose logs -f

# Parar todos os serviços
docker-compose down
```

### Executando localmente (desenvolvimento)

```bash
# Instalar dependências de todos os serviços
npm run install:all

# Subir apenas infraestrutura (Kafka, PostgreSQL, Redis)
docker-compose up -d kafka postgres redis

# Executar serviços em modo desenvolvimento
npm run dev:all
```

## 📡 Comunicação entre Microserviços

### Síncrona (HTTP/REST)
- Frontend → API Gateway → Microserviços
- Usado para operações que precisam de resposta imediata

### Assíncrona (Kafka)
- Orders Service → Kafka → Notifications Service
- Usado para eventos que não precisam de resposta imediata

### Tópicos Kafka

| Tópico | Produtor | Consumidor | Descrição |
|--------|----------|------------|-----------|
| `order.created` | orders-service | notifications-service | Novo pedido criado |
| `order.updated` | orders-service | notifications-service | Status do pedido alterado |
| `user.registered` | auth-service | notifications-service | Novo usuário registrado |

## 🔐 Autenticação

- JWT (JSON Web Tokens)
- Access Token (15min) + Refresh Token (7 dias)
- Tokens validados no API Gateway

## 🐳 Docker

Cada serviço tem seu próprio Dockerfile otimizado com multi-stage build para produção.

## ☸️ Kubernetes

Manifests disponíveis em `infrastructure/kubernetes/` incluindo:
- Deployments
- Services
- ConfigMaps
- Secrets
- Ingress
- HorizontalPodAutoscaler

## 📊 Monitoramento (futuro)

- Prometheus para métricas
- Grafana para dashboards
- Jaeger para tracing distribuído

## 🧪 Testes

```bash
# Testes unitários
npm run test

# Testes e2e
npm run test:e2e

# Coverage
npm run test:cov
```
