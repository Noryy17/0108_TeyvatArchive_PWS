# Teyvat Archive
## System Design

[View System Design](docs/SYSTEM-DESIGN.md)
> A RESTful API for exploring and managing the world of Teyvat.

![Status](https://img.shields.io/badge/Status-In_Development-D4A373?style=flat-square)
![Version](https://img.shields.io/badge/Version-0.1.0-264653?style=flat-square)

## About the Project

Teyvat Archive merupakan REST API berbasis Node.js dan PostgreSQL
yang dirancang untuk mengelola informasi dunia Genshin Impact.

Project ini dikembangkan sebagai tugas akhir mata kuliah
Pengembangan Web Service, Universitas Muhammadiyah Yogyakarta.

## Project Objectives

- Membangun REST API yang terstruktur.
- Mengimplementasikan relational database.
- Menerapkan authentication dan authorization.
- Menyediakan dokumentasi API yang mudah digunakan.
- Mengimplementasikan fitur CRUDS.

## Project Scope

| Module | Description |
|---|---|
| Regions | Informasi wilayah Teyvat |
| Characters | Informasi karakter |
| Foods | Informasi makanan |
| Weapons | Informasi senjata |
| Artifacts | Informasi set artefak |

## Development Status

Currently in active development.


## Tech Stack

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Sequelize](https://img.shields.io/badge/Sequelize-52B0E7?style=flat-square&logo=sequelize&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=black)
![Postman](https://img.shields.io/badge/Postman-FF6C37?style=flat-square&logo=postman&logoColor=white)

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Sequelize | Object Relational Mapping |
| JWT | Authentication |
| Bcrypt | Password hashing |
| Swagger | API documentation |
| Postman | API testing |
| Supabase | Cloud database |
| Vercel | API deployment |

## Feature Roadmap

### Infrastructure

- [x] Project initialization
- [x] Express server
- [x] PostgreSQL configuration
- [x] Sequelize database connection
- [x] Health check endpoint

### Authentication & Authorization

- [ ] User registration
- [ ] User login
- [ ] JWT access token
- [ ] Refresh token
- [ ] Role-based authorization
- [ ] Logout

### Core Features

| Module | Create | Read | Update | Delete | Search |
|---|---|---|---|---|---|
| Regions | Pending | Pending | Pending | Pending | Pending |
| Characters | Pending | Pending | Pending | Pending | Pending |
| Foods | Pending | Pending | Pending | Pending | Pending |
| Weapons | Pending | Pending | Pending | Pending | Pending |
| Artifacts | Pending | Pending | Pending | Pending | Pending |

### Documentation & Deployment

- [ ] Software Requirements Specification
- [ ] System Design
- [ ] Entity Relationship Diagram
- [ ] Use Case Diagram
- [ ] Swagger documentation
- [ ] API testing
- [ ] Supabase integration
- [ ] Vercel deployment


## API Testing & Evidence

### Server and Database Connection

The Express server successfully starts after
establishing a connection with PostgreSQL.

![Server Startup](docs/screenshots/01-server-startup.png)

### Root Endpoint

- Method: GET
- Endpoint: /
- Status: 200 OK

![Root Endpoint](docs/screenshots/02-root-endpoint.png)

### Health Check

- Method: GET
- Endpoint: /api/health
- Status: 200 OK

![Health Check](docs/screenshots/03-health-check.png)


## Weekly Development Progress

### Week 1 | 14–20 December 2026

| Date | Activity | Status |
|---|---|---|
| 16 Dec 2026 | GitHub repository initialization | Completed |

### Week 2 | 21–27 December 2026

| Date | Activity | Status |
|---|---|---|
| 21 Dec 2026 | Backend initialization and dependencies | Completed |
| 21 Dec 2026 | Express server configuration | Completed |
| 21 Dec 2026 | PostgreSQL and Sequelize connection | Completed |
| 21 Dec 2026 | Project overview and feature roadmap | Completed |
| 21 Dec 2026 | System architecture design | Completed |
| 21 Dec 2026 | Initial API testing and documentation | Completed |

### Upcoming Development

- Database models and relationships
- Authentication and authorization
- CRUDS implementation
- Input validation and error handling
- Swagger API documentation
- Supabase and Vercel deployment