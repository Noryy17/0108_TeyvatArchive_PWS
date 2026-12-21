# System Design

## 1. System Overview

Teyvat Archive menggunakan arsitektur REST API
dengan pemisahan tanggung jawab antara Routes,
Middleware, Controllers, Models, dan Database.

## 2. System Architecture

```mermaid
flowchart TD
    A[Client / Postman / Swagger]
    B[Express Application]
    C[Routes]
    D[Middleware]
    E[Controllers]
    F[Sequelize Models]
    G[(PostgreSQL Database)]

    A -->|HTTP Request| B
    B --> C
    C --> D
    D --> E
    E --> F
    F <-->|Query and Data| G
    F --> E
    E -->|JSON Response| A

    style A fill:#E7EDF4,color:#163631,stroke:#4169E1
    style B fill:#0B3234,color:#FFFFFF,stroke:#33716B
    style C fill:#DCEBE4,color:#163631,stroke:#33716B
    style D fill:#F5EBD6,color:#163631,stroke:#E8C584
    style E fill:#DCEBE4,color:#163631,stroke:#33716B
    style F fill:#E7EDF4,color:#163631,stroke:#4169E1
    style G fill:#0B3234,color:#FFFFFF,stroke:#33716B
```

## 3. Component Responsibilities

| Component | Responsibility |
|---|---|
| Client | Mengirim request dan menerima response |
| Routes | Menentukan endpoint API |
| Middleware | Memeriksa token, role, dan validasi |
| Controllers | Menangani logika aplikasi |
| Models | Mengelola data dan relasi database |
| Database | Menyimpan data secara persisten |

## 4. API Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Routes
    participant M as Middleware
    participant CT as Controller
    participant DB as PostgreSQL

    C->>R: POST /api/characters
    R->>M: Validate request
    alt Authorized
        M->>CT: Forward request
        CT->>DB: Insert via Sequelize
        DB-->>CT: Return new record
        CT-->>C: 201 Created
    else Unauthorized
        M-->>C: 401 or 403
    end
```

## 5. Design Principles

- Separation of Concerns
- Modular Architecture
- RESTful API Design
- Consistent JSON Response
- Secure Authentication
- Maintainable Code

## 6. Deployment Architecture

```mermaid
flowchart LR
    A[Client] -->|HTTPS| B[Vercel]
    B -->|Database Connection| C[(Supabase PostgreSQL)]
    D[GitHub Repository] -->|Deployment| B
```

## 7. Implementation Status

This document describes the target architecture.
Further implementation will be completed progressively.