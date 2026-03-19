# 💬 UM Chat — P2P Мессенджер

> Полнофункциональное чат-приложение с видеозвонками, файлами (SHA-256) и PWA поддержкой.

![Version](https://img.shields.io/badge/version-1.0-blue.svg) ![Java](https://img.shields.io/badge/java-17+-orange.svg) ![Spring Boot](https://img.shields.io/badge/spring_boot-3.3.4-green.svg) ![Angular](https://img.shields.io/badge/angular-18.2-red.svg)

---

## 🎯 Фичи

✅ Чаты 1:1/групповые | ✅ WebRTC видеозвонки | ✅ Загрузка файлов | ✅ Реакции | ✅ Поиск | ✅ Стикеры | ✅ PWA | ✅ ngrok

---

## 🏗️ Архитектура

**Backend:** Spring Boot Controllers → Services → Repositories → Database (H2/PostgreSQL)
**Frontend:** Angular Components → Core Services → HTTP Client → API

---

## 🛠️ Технологический стек

**Backend:** Spring Boot 3.3.4 | Java 17+ | Spring Security (JWT) | Spring Data JPA | WebSocket | H2/PostgreSQL

**Frontend:** Angular 18.2 | TypeScript 5.x | Material Design | RxJS 7.x | SCSS | PWA

**Требования:** Java 17+, Node.js 20+

---

## 🚀 Быстрый старт

### Backend
```bash
cd P2P_Chat
./gradlew bootRun        # или gradlew.bat bootRun на Windows
```
✅ http://localhost:8080 | H2: http://localhost:8080/h2-console

### Frontend
```bash
cd frontend
npm install && npm start
```
✅ http://localhost:4200

### Тестирование
1. Регистрируйте Alice (username: alice, password: password123)
2. Регистрируйте Bob (username: bob, password: password123)
3. Alice ищет "bob" → начинайте чат

---

## 🌐 ngrok (интернет доступ)

```bash
ngrok http 8080  # Получите URL типа https://abc123.ngrok-free.app
```

Обновите `frontend/src/environments/environment.ts`:
```typescript
apiUrl: 'https://abc123.ngrok-free.app/api',
wsUrl: 'https://abc123.ngrok-free.app'
```

Пересоберите: `npm run build:prod` и поделитесь ссылкой

---

## 📁 Структура проекта

**Backend:**
```
src/main/java/code/
├── config/ (Security, WebSocket, Async)
├── security/ (JWT, Auth Filter)
├── model/ (10 entities: User, Chat, Message, Attachment, etc.)
├── dto/ (19 DTOs for API)
├── repository/ (10+ JPA repos)
├── service/ (12 services: Auth, Chat, Message, File, Search, etc.)
└── controller/ (10 REST controllers)
```

**Frontend:**
```
src/app/
├── core/services/ (14 services)
├── core/models/ (6 interfaces)
├── core/guards/ (Auth guards)
├── core/interceptors/ (JWT, Error)
├── features/auth/ (Login, Register)
├── features/chats/ (Chats, messages, dialogs)
├── features/call/ (WebRTC)
├── features/settings/ (Profile)
└── shared/components/ (UI components)
```

---

## 🔗 API Endpoints (40+)

| Группа | Endpoints |
|--------|-----------|
| **Auth** | POST /api/auth/register \| POST /api/auth/login |
| **Users** | GET /api/users/me \| GET /api/users/{id} \| GET /api/users/search?query= |
| **Chats** | GET /api/chats \| POST /api/chats \| GET/PUT/DELETE /api/chats/{id} \| POST/DELETE /api/chats/{id}/members/{userId} |
| **Messages** | GET /api/messages/chat/{id} \| POST /api/messages \| PUT/DELETE /api/messages/{id} \| POST/DELETE /api/messages/{id}/pin |
| **Files** | POST /api/files/upload \| GET /api/files/{filename} |
| **Reactions** | POST /api/reactions \| DELETE /api/reactions/{id} \| GET /api/messages/{id}/reactions |
| **Search** | GET /api/search/users?query= \| GET /api/search/messages?chatId=&query= |

---

## 🔌 WebSocket

**Endpoint:** `ws://localhost:8080/ws` (SockJS)

| Функция | Subscribe | Send |
|---------|-----------|------|
| **Messages** | `/topic/chat/{chatId}` | `/app/chat/{chatId}/send` |
| **Calls** | `/topic/call/{chatId}` | `/app/call/{chatId}/signal` (WebRTC) |

---

## 📱 PWA

Chrome: Нажмите ⋮ → "Добавить на главный экран" для установки на Android. Работает offline, push-уведомления, не требует App Store.

---

## ⚙️ Конфигурация

**application.properties:**
```properties
server.port=8080
spring.datasource.url=jdbc:h2:file:./data/um_chat
spring.h2.console.enabled=true
app.jwtSecret=your_secret_key_here_at_least_32_chars
app.jwtExpirationMs=86400000
```

**Тестирование:**
```bash
# Регистрация
curl -X POST http://localhost:8080/api/auth/register -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@example.com","password":"password123"}'

# Логин
curl -X POST http://localhost:8080/api/auth/login -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"password123"}'

# Поиск пользователя
curl -X GET "http://localhost:8080/api/users/search?query=bob" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 🔒 Безопасность

- **JWT:** HS256, 24 часа, LocalStorage, Header: `Authorization: Bearer <token>`
- **Файлы:** SHA-256 хеширование, дедупликация
- **CORS:** localhost:4200, ngrok URL
- **Spring Security:** Все endpoints защищены (кроме /api/auth/*)

---

## 🚀 Production

**Docker:**
```dockerfile
FROM openjdk:17-jdk-slim
WORKDIR /app
COPY build/libs/P2P_Chat-1.0-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

**Environment:**
```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/um_chat
SPRING_DATASOURCE_USERNAME=postgres
APP_JWT_SECRET=your_secret_key
APP_BASE_URL=https://your-domain.com
```

---

## 📚 Ссылки

- [Spring Boot](https://spring.io/projects/spring-boot)
- [Angular](https://angular.io/docs)
- [WebRTC](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [JWT](https://jwt.io/introduction)

---

## 🤝 Contributing

**Backend:** @Service, DTOs, @Transactional  
**Frontend:** Standalone components, services в core/, models в core/models  
**Commits:** Атомарные, descriptive (например: `feat: add WebRTC support`)

---

## 📝 MIT License

**Версия:** 1.0.0 | **Обновлено:** 2026-03-19

