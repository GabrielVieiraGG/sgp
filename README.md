<div align="center">

# SGP — Sistema de Gestão de Processos

Aplicação web full-stack para gestão de empresas, portfólio de projetos, tarefas com dependências e cronogramas em **Gráfico de Gantt**.

![Java](https://img.shields.io/badge/Java-17+-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-6DB33F?style=for-the-badge&logo=springsecurity&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

[Funcionalidades](#funcionalidades) • [Segurança](#segurança) • [Como Executar](#como-executar-localmente) • [API](#endpoints-da-api)

</div>

---

## Funcionalidades

- **Dashboard Gerencial:** KPIs em tempo real (total de projetos, em andamento, atrasados e orçamento previsto) e acesso rápido aos projetos recentes.
- **Gestão de Empresas:** CRUD completo de clientes com contatos gerenciais e operacionais.
- **Gestão de Projetos:** controle de programa, status, progresso (%), datas previstas/reais, custos, consultoria, metodologia e equipe.
- **Workspace & Gráfico de Gantt:** painel dedicado por projeto com edição protegida, gestão de tarefas em modal (com dependências) e cronograma interativo via **Frappe Gantt** (zoom por *Horas, Dia, Semana e Mês*).
- **Autenticação:** tela de login dedicada e encerramento seguro de sessão.

---

## Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Backend** | Java 17+, Spring Boot, Spring Data JPA, Spring Security, Bean Validation |
| **Banco de Dados** | PostgreSQL |
| **Frontend** | HTML5, CSS3, JavaScript puro (Fetch API), Frappe Gantt `0.6.1`, Material Symbols |
| **Build** | Apache Maven |

---

## Segurança

| Camada | Implementação |
| :--- | :--- |
| **Autenticação** | Bloqueio padrão em todas as rotas, senhas com **BCrypt** e credenciais via variáveis de ambiente (`SGP_USER`, `SGP_PASSWORD`). |
| **Sessão & CSRF** | Cookies `HttpOnly` e `SameSite=Strict`, migração de sessão no login (`migrateSession`) e proteção CSRF via `XSRF-TOKEN` / `X-XSRF-TOKEN`. |
| **Anti-XSS** | Escape de HTML em todas as renderizações dinâmicas (tabelas, badges e popup do Gantt) e uso de `textContent`. |
| **Validação & Integridade** | DTOs (`Java Records`) com `@Valid` contra *Mass Assignment*, além de bloqueio de auto-dependência e ciclos entre tarefas. |
| **Banco de Dados** | Consultas parametrizadas via Spring Data JPA (*Prepared Statements*) contra SQL Injection. |
| **Cabeçalhos & Erros** | `X-Frame-Options: DENY`, `nosniff`, `CSP` e `GlobalExceptionHandler` sem exposição de *stack traces*. |

---

## Como Executar Localmente

### Pré-requisitos

- **Java JDK 17+**
- **Apache Maven**
- **PostgreSQL** em execução

### Passo a passo

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/GabrielVieiraGG/sgp.git
   cd sgp
   ```

2. **Crie o banco de dados no PostgreSQL:**
   ```sql
   CREATE DATABASE sgp;
   ```

3. **Configure o arquivo de ambiente:**
   Copie `application.properties.example` para `application.properties` (em `src/main/resources/`) e preencha suas credenciais:
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/sgp
   spring.datasource.username=SEU_USUARIO_POSTGRES
   spring.datasource.password=SUA_SENHA_POSTGRES

   server.error.include-stacktrace=never
   server.error.include-message=never
   server.servlet.session.cookie.http-only=true
   server.servlet.session.cookie.same-site=strict

   sgp.security.username=${SGP_USER:admin}
   sgp.security.password=${SGP_PASSWORD:SuaSenhaForteAqui123!}
   ```

> [!IMPORTANT]
> Em produção com HTTPS, adicione `server.servlet.session.cookie.secure=true` e defina `SGP_USER` e `SGP_PASSWORD` exclusivamente por variáveis de ambiente.

4. **Inicie a aplicação:**
   ```bash
   mvn spring-boot:run
   ```
   *(Ou execute a classe `com.sgp.api.ApiApplication` pelo IntelliJ IDEA após recarregar o `pom.xml`.)*

5. **Acesse no navegador:**
   Abra `http://localhost:8080` e faça login com as credenciais configuradas no passo 3.

---

## Detalhes Técnicos

<details>
<summary><strong>Endpoints da API</strong> (clique para expandir)</summary>

<br>

Todas as rotas exigem sessão autenticada, exceto `/login`:

| Recurso | Método | Rota | Descrição |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/login` | Autentica e inicia a sessão |
| **Auth** | `POST` | `/logout` | Encerra a sessão e limpa os cookies |
| **Empresas** | `GET` / `POST` | `/empresas` | Lista ou cadastra empresas |
| **Empresas** | `GET` / `PUT` / `DELETE` | `/empresas/{id}` | Busca, atualiza ou exclui empresa |
| **Projetos** | `GET` / `POST` | `/projetos` | Lista ou cadastra projetos |
| **Projetos** | `GET` / `PUT` / `DELETE` | `/projetos/{id}` | Busca, atualiza ou exclui projeto |
| **Tarefas** | `GET` / `POST` | `/tarefas` | Lista ou cadastra tarefas |
| **Tarefas** | `GET` | `/tarefas/projeto/{idProjeto}` | Lista tarefas do projeto (Gantt) |
| **Tarefas** | `GET` / `PUT` / `DELETE` | `/tarefas/{id}` | Busca, atualiza ou exclui tarefa |

</details>

<details>
<summary><strong>Estrutura de Pastas</strong> (clique para expandir)</summary>

<br>

```text
src/main/
├── java/com/sgp/api/
│   ├── ApiApplication.java          # Classe principal do Spring Boot
│   ├── controller/                  # Endpoints REST (Empresa, Projeto, Tarefa)
│   ├── dto/                         # Records de entrada com Bean Validation
│   ├── exception/                   # GlobalExceptionHandler
│   ├── model/                       # Entidades JPA
│   ├── repository/                  # Interfaces Spring Data JPA
│   └── security/                    # SecurityConfig (Spring Security)
└── resources/
    ├── application.properties.example
    └── static/
        ├── index.html               # Dashboard, CRUDs e Workspace
        ├── login.html               # Tela de login
        ├── css/                     # Estilos globais, formulários e tabelas
        └── js/                      # Navegação (app.js) e API segura (api.js)
```

</details>