# Deploy no Kubernetes

Este guia explica como fazer deploy do Sistema de Pedidos em um cluster Kubernetes.

## Pré-requisitos

- **kubectl** configurado
- **Cluster Kubernetes** (Minikube, Kind, Docker Desktop K8s, ou cloud)
- **Docker** para build das imagens

## Usando Minikube (Local)

### Passo 1: Iniciar o Minikube

```bash
# Iniciar com recursos adequados
minikube start --cpus=4 --memory=8192 --driver=docker

# Habilitar Ingress
minikube addons enable ingress
```

### Passo 2: Build das imagens no contexto do Minikube

```bash
# Usar o Docker do Minikube
eval $(minikube docker-env)

# Build das imagens
docker build -t auth-service:latest ./services/auth-service
docker build -t orders-service:latest ./services/orders-service
docker build -t notifications-service:latest ./services/notifications-service
docker build -t api-gateway:latest ./services/api-gateway
docker build -t frontend:latest ./frontend
```

### Passo 3: Aplicar os manifests

```bash
# Criar namespace e recursos na ordem correta
kubectl apply -f infrastructure/kubernetes/namespace.yaml
kubectl apply -f infrastructure/kubernetes/configmap.yaml
kubectl apply -f infrastructure/kubernetes/secrets.yaml

# Infraestrutura (na ordem de dependência)
kubectl apply -f infrastructure/kubernetes/postgres.yaml
kubectl apply -f infrastructure/kubernetes/redis.yaml
kubectl apply -f infrastructure/kubernetes/kafka.yaml

# Aguardar infraestrutura ficar pronta
kubectl wait --for=condition=ready pod -l app=postgres -n microservices --timeout=120s
kubectl wait --for=condition=ready pod -l app=redis -n microservices --timeout=60s
kubectl wait --for=condition=ready pod -l app=kafka -n microservices --timeout=120s

# Microserviços
kubectl apply -f infrastructure/kubernetes/auth-service.yaml
kubectl apply -f infrastructure/kubernetes/orders-service.yaml
kubectl apply -f infrastructure/kubernetes/notifications-service.yaml
kubectl apply -f infrastructure/kubernetes/api-gateway.yaml
kubectl apply -f infrastructure/kubernetes/frontend.yaml

# Ingress
kubectl apply -f infrastructure/kubernetes/ingress.yaml
```

### Passo 4: Configurar hosts locais

Adicione ao seu arquivo hosts (`/etc/hosts` no Linux/Mac, `C:\Windows\System32\drivers\etc\hosts` no Windows):

```
127.0.0.1 orders.local api.orders.local
```

### Passo 5: Acessar a aplicação

```bash
# Obter IP do Minikube
minikube ip

# Ou usar tunnel para expor os serviços
minikube tunnel
```

Acesse:
- Frontend: http://orders.local
- API: http://api.orders.local/api

## Comandos Úteis do Kubernetes

```bash
# Ver todos os pods
kubectl get pods -n microservices

# Ver logs de um pod
kubectl logs -f deployment/auth-service -n microservices

# Escalar um deployment
kubectl scale deployment orders-service --replicas=5 -n microservices

# Ver eventos do namespace
kubectl get events -n microservices --sort-by='.lastTimestamp'

# Executar comando dentro de um pod
kubectl exec -it deployment/auth-service -n microservices -- sh

# Ver métricas (se metrics-server estiver instalado)
kubectl top pods -n microservices

# Descrever um pod (para debug)
kubectl describe pod <pod-name> -n microservices

# Deletar tudo do namespace
kubectl delete namespace microservices
```

## Monitoramento

### Instalando Metrics Server (para HPA)

```bash
# No Minikube
minikube addons enable metrics-server

# Em outros clusters
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

### Verificando HPA

```bash
# Ver status dos HPAs
kubectl get hpa -n microservices

# Ver detalhes
kubectl describe hpa orders-service-hpa -n microservices
```

## Troubleshooting Kubernetes

### Pod em CrashLoopBackOff

```bash
# Ver logs do pod
kubectl logs <pod-name> -n microservices --previous

# Descrever o pod para ver eventos
kubectl describe pod <pod-name> -n microservices
```

### Pod em Pending

```bash
# Verificar se há recursos suficientes
kubectl describe pod <pod-name> -n microservices

# Ver nodes disponíveis
kubectl get nodes -o wide
```

### Serviço não acessível

```bash
# Verificar se o service existe
kubectl get svc -n microservices

# Verificar endpoints
kubectl get endpoints -n microservices

# Port-forward para teste direto
kubectl port-forward svc/api-gateway 3001:3001 -n microservices
```

## Arquitetura no Kubernetes

```
                         ┌─────────────────────┐
                         │      Ingress        │
                         │  (nginx-controller) │
                         └─────────────────────┘
                                   │
                  ┌────────────────┼────────────────┐
                  ▼                ▼                ▼
          ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
          │  Frontend   │  │ API Gateway │  │   (outros)  │
          │  (2 pods)   │  │  (2 pods)   │  │             │
          └─────────────┘  └─────────────┘  └─────────────┘
                                   │
          ┌────────────────────────┼────────────────────────┐
          ▼                        ▼                        ▼
   ┌─────────────┐          ┌─────────────┐          ┌─────────────┐
   │ Auth Service│          │Orders Service│         │Notifications│
   │  (2-5 pods) │          │  (2-10 pods)│          │  (2-5 pods) │
   │    + HPA    │          │    + HPA    │          │    + HPA    │
   └─────────────┘          └─────────────┘          └─────────────┘
          │                        │                        │
          │                        ▼                        │
          │                 ┌─────────────┐                 │
          │                 │    Kafka    │─────────────────┤
          │                 │  (1 pod)    │                 │
          │                 └─────────────┘                 │
          ▼                                                 ▼
   ┌─────────────┐                                   ┌─────────────┐
   │ PostgreSQL  │                                   │    Redis    │
   │(StatefulSet)│                                   │  (1 pod)    │
   └─────────────┘                                   └─────────────┘
```

## Produção

Para ambientes de produção, considere:

1. **Secrets Management**: Use HashiCorp Vault ou Sealed Secrets
2. **Monitoring**: Prometheus + Grafana
3. **Logging**: ELK Stack ou Loki
4. **Tracing**: Jaeger ou Zipkin
5. **Service Mesh**: Istio ou Linkerd (opcional)
6. **CI/CD**: GitHub Actions, GitLab CI, ArgoCD
7. **TLS**: Cert-Manager para certificados automáticos
