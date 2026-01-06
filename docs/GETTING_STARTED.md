# Guia de Início Rápido

Este guia vai te ajudar a rodar o Sistema de Pedidos localmente usando Docker.

## Pré-requisitos

- **Docker Desktop** instalado e rodando
- **Node.js 18+** (para desenvolvimento local)
- **Git** para clonar o repositório

## Estrutura do Projeto

```
microservicosarquitetura/
├── services/
│   ├── auth-service/        # Autenticação JWT
│   ├── orders-service/      # CRUD de pedidos
│   ├── notifications-service/ # Notificações via Kafka
│   └── api-gateway/         # Ponto de entrada
├── frontend/                # React + Vite + TailwindCSS
├── infrastructure/
│   ├── docker/              # Scripts Docker
│   └── kubernetes/          # Manifests K8s
└── shared/types/            # Tipos TypeScript compartilhados
```

## Executando com Docker Compose (Recomendado)

### Passo 1: Subir a infraestrutura

```bash
# Subir toda a stack
docker-compose up -d

# Ver os logs
docker-compose logs -f
```

### Passo 2: Aguardar os serviços iniciarem

Os serviços levam alguns segundos para iniciar. Verifique o status:

```bash
# Ver status dos containers
docker-compose ps

# Verificar saúde do sistema
curl http://localhost:3001/api/health
```

### Passo 3: Acessar a aplicação

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:3001/api
- **Kafka UI**: http://localhost:8080 (para visualizar tópicos e mensagens)

## Executando Localmente (Desenvolvimento)

Para desenvolvimento, você pode rodar apenas a infraestrutura no Docker e os serviços localmente.

### Passo 1: Instalar dependências

```bash
# Instalar todas as dependências
npm run install:all
```

### Passo 2: Subir apenas a infraestrutura

```bash
# Subir Kafka, PostgreSQL e Redis
docker-compose up -d zookeeper kafka postgres redis kafka-ui
```

### Passo 3: Configurar variáveis de ambiente

Copie os arquivos `.env.example` para `.env` em cada serviço:

```bash
# Auth Service
cp services/auth-service/.env.example services/auth-service/.env

# Orders Service (criar manualmente baseado no auth)
# Notifications Service (criar manualmente baseado no auth)
```

### Passo 4: Executar as migrations do Prisma

```bash
# Auth Service
cd services/auth-service
npx prisma migrate dev
cd ../..

# Orders Service
cd services/orders-service
npx prisma migrate dev
cd ../..
```

### Passo 5: Rodar os serviços

Em terminais separados:

```bash
# Terminal 1 - Auth Service
npm run dev:auth

# Terminal 2 - Orders Service
npm run dev:orders

# Terminal 3 - Notifications Service
npm run dev:notifications

# Terminal 4 - API Gateway
npm run dev:gateway

# Terminal 5 - Frontend
npm run dev:frontend
```

## Testando a Aplicação

### 1. Criar uma conta

- Acesse http://localhost:3000
- Clique em "Cadastre-se"
- Preencha nome, email e senha

### 2. Fazer login

- Use o email e senha cadastrados
- Você será redirecionado para o Dashboard

### 3. Criar um pedido

- Clique em "Novo Pedido"
- Adicione itens ao pedido
- Preencha o endereço de entrega
- Clique em "Criar Pedido"

### 4. Ver notificações

- Ao criar o pedido, uma notificação será criada automaticamente via Kafka
- Acesse "Notificações" no menu lateral

## Fluxo da Mensageria (Kafka)

Quando você cria um pedido:

1. **Orders Service** → Publica evento `order.created` no Kafka
2. **Kafka** → Distribui a mensagem para os consumidores
3. **Notifications Service** → Consome o evento e cria uma notificação

Você pode ver esse fluxo no **Kafka UI** (http://localhost:8080):
- Acesse "Topics" para ver os tópicos criados
- Clique em um tópico para ver as mensagens

## Comandos Úteis

```bash
# Ver logs de um serviço específico
docker-compose logs -f auth-service

# Reiniciar um serviço
docker-compose restart orders-service

# Parar tudo
docker-compose down

# Parar e remover volumes (limpa dados)
docker-compose down -v

# Rebuild das imagens
docker-compose build --no-cache
```

## Endpoints da API

### Autenticação

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | /api/auth/register | Criar conta |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Perfil do usuário |

### Pedidos

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | /api/orders | Criar pedido |
| GET | /api/orders | Listar pedidos |
| GET | /api/orders/:id | Buscar pedido |
| PATCH | /api/orders/:id/status | Atualizar status |
| DELETE | /api/orders/:id | Cancelar pedido |

### Notificações

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | /api/notifications | Listar notificações |
| GET | /api/notifications/unread-count | Contar não lidas |
| PATCH | /api/notifications/:id/read | Marcar como lida |
| PATCH | /api/notifications/read-all | Marcar todas como lidas |

## Troubleshooting

### Erro: "Connection refused" no Kafka

Aguarde alguns segundos após subir os containers. O Kafka demora para iniciar.

### Erro: "Database connection failed"

Verifique se o PostgreSQL está rodando:
```bash
docker-compose ps postgres
```

### Erro: "JWT invalid"

O token JWT expira em 15 minutos. Faça login novamente.

### Frontend não conecta à API

Verifique se a variável `VITE_API_URL` está correta no frontend.
