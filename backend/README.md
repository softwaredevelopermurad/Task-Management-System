# Task Management System — Backend

Node.js 20+ · Express 5 · MongoDB (Mongoose 9) · JWT (access + refresh) · Joi · Pino

---

## 1. Qovluq strukturu

```
backend/
├── config/
│   ├── env.js               .env oxunur və yoxlanır (səhvdirsə server başlamır)
│   ├── database.js          MongoDB bağlantısı, retry, pool, timeout-lar
│   └── logger.js            Pino logger (dev: rəngli, prod: JSON)
│
├── controllers/             Biznes məntiqi (sorğunu emal edib cavab qaytarır)
│   ├── auth.js              register, login, refresh, logout
│   ├── user.js              profil, şifrə dəyişmə, admin idarəsi
│   ├── project.js           layihələr, üzvlər, statistika
│   ├── task.js              tapşırıqlar (filtr, axtarış, səhifələmə)
│   ├── comment.js           tapşırıq şərhləri
│   └── dashboard.js         ana səhifə xülasəsi
│
├── middleware/
│   ├── auth.js              protect (JWT yoxlama), authorize (rol yoxlama)
│   ├── validate.js          Joi ilə body/query/params yoxlaması
│   ├── errorHandler.js      404 + mərkəzi xəta idarəsi
│   ├── rateLimiter.js       sorğu limiti (brute-force, DDoS qarşısı)
│   └── sanitize.js          NoSQL injection qarşısı
│
├── models/
│   ├── User.js
│   ├── Project.js
│   ├── Task.js
│   ├── Comment.js
│   └── RefreshToken.js      sessiyalar (refresh token rotation)
│
├── routers/
│   ├── index.js             bütün route-ları /api/v1 altında birləşdirir
│   ├── auth.js
│   ├── user.js
│   ├── project.js
│   ├── task.js
│   ├── comment.js           /tasks/:taskId/comments (iç-içə)
│   ├── dashboard.js
│   └── health.js            /health, /health/ready
│
├── utils/
│   ├── AppError.js          xəta sinfi
│   ├── apiResponse.js       vahid cavab formatı
│   ├── token.js             JWT və refresh token yaratma/yoxlama
│   ├── session.js           sessiya yaratma, rotation, ləğv, cookie
│   ├── pagination.js        səhifələmə, sıralama, regex escape
│   ├── projectAccess.js     "kim nəyə baxa bilər" qaydaları
│   └── validators/          Joi sxemləri (hər resurs üçün ayrıca)
│       ├── common.js
│       ├── auth.js
│       ├── user.js
│       ├── project.js
│       ├── task.js
│       └── comment.js
│
├── scripts/
│   └── createAdmin.js       ilk admini yaratmaq üçün
│
├── app.js                   Express tətbiqi (middleware ardıcıllığı)
├── server.js                GİRİŞ NÖQTƏSİ: DB qoşulma, server, graceful shutdown
├── .env.example
├── .gitignore
└── package.json
```

**Sorğunun yolu:** `server.js` → `app.js` → `routers/index.js` → `routers/task.js` → `middleware (protect, validate)` → `controllers/task.js` → `models/Task.js` → cavab. Xəta olarsa → `middleware/errorHandler.js`.

---

## 2. Quraşdırma

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

`.env` faylında `JWT_ACCESS_SECRET` dəyərini dəyişin:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

MongoDB işləməlidir (lokal və ya MongoDB Atlas). Sonra:

```bash
npm run dev        # development (fayl dəyişəndə avtomatik restart)
npm start          # production
```

İlk admin:

```bash
npm run create-admin -- --email admin@example.com --password Admin12345 --name "Admin"
```

Yoxlama: `http://localhost:5000/health` → `{"success":true,"status":"ok",...}`

---

## 3. API endpoint-ləri (`/api/v1`)

### Auth
| Metod | URL | Təsvir |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` |
| POST | `/auth/login` | `{ email, password }` → `accessToken` + refresh cookie |
| POST | `/auth/refresh` | cookie ilə yeni `accessToken` |
| POST | `/auth/logout` | bu cihazdan çıxış |
| POST | `/auth/logout-all` | 🔒 bütün cihazlardan çıxış |

### Users 🔒
| Metod | URL | Təsvir |
|---|---|---|
| GET | `/users/me` | profilim |
| PATCH | `/users/me` | `{ name }` |
| PATCH | `/users/me/password` | `{ currentPassword, newPassword }` |
| GET | `/users` | [admin] `?search=&role=&isActive=&page=&limit=` |
| GET | `/users/:userId` | [admin] |
| PATCH | `/users/:userId` | [admin] `{ role, isActive }` |

### Projects 🔒
| Metod | URL | Təsvir |
|---|---|---|
| GET | `/projects` | `?search=&status=active\|archived&sort=-updatedAt&page=&limit=` |
| POST | `/projects` | `{ name, description }` |
| GET | `/projects/:projectId` | detallar + üzvlər + `myRole` |
| PATCH | `/projects/:projectId` | [owner/manager] `{ name, description, status }` |
| DELETE | `/projects/:projectId` | [owner] tapşırıq və şərhlərlə birlikdə |
| GET | `/projects/:projectId/stats` | status/prioritet sayları, gecikənlər, faiz |
| POST | `/projects/:projectId/members` | [owner/manager] `{ email, role: member\|manager }` |
| PATCH | `/projects/:projectId/members/:userId` | [owner] `{ role }` |
| DELETE | `/projects/:projectId/members/:userId` | üzvü çıxar / özün çıx |

### Tasks 🔒
| Metod | URL | Təsvir |
|---|---|---|
| GET | `/tasks` | filtrlər aşağıda |
| POST | `/tasks` | `{ project, title, description, status, priority, assignee, dueDate, tags }` |
| GET | `/tasks/:taskId` | tapşırıq + `permissions { canEdit, canDelete }` |
| PATCH | `/tasks/:taskId` | istənilən sahə (project-dən başqa) |
| DELETE | `/tasks/:taskId` | yaradan və ya owner/manager |

**`GET /tasks` filtrləri:**
`project`, `status` (təkrar oluna bilər: `?status=todo&status=review`), `priority`, `assignee=me|unassigned|<userId>`, `tag`, `search`, `dueFrom`, `dueTo`, `overdue=true`, `sort=-dueDate,priority`, `page`, `limit` (maks. 100).

Status: `todo`, `in_progress`, `review`, `done` · Prioritet: `low`, `medium`, `high`, `urgent`

### Comments 🔒
| Metod | URL |
|---|---|
| GET / POST | `/tasks/:taskId/comments` |
| PATCH / DELETE | `/tasks/:taskId/comments/:commentId` |

### Dashboard 🔒
`GET /dashboard` → layihə sayı, mənim tapşırıqlarım (statusa görə), gecikənlər, 7 gün ərzində bitənlər.

---

## 4. Cavab formatı

```json
// Uğurlu
{ "success": true, "message": "Task created", "data": { "task": { } } }

// Siyahı
{ "success": true, "data": { "tasks": [] },
  "meta": { "page": 1, "limit": 20, "total": 57, "totalPages": 3, "hasNextPage": true, "hasPrevPage": false } }

// Xəta
{ "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Validation failed",
             "details": [{ "location": "body", "field": "title", "message": "title is required" }],
             "requestId": "3f1c..." } }
```

---

## 5. Frontend inteqrasiyası (vacib)

1. Login cavabındakı `accessToken`-i **yaddaşda** saxlayın (React state / store). `localStorage`-a yazmayın (XSS riski).
2. Hər sorğuda: `Authorization: Bearer <accessToken>`.
3. Axios-da `withCredentials: true` (refresh cookie göndərilsin).
4. Cavab `401` və `error.code === "TOKEN_EXPIRED"` olarsa → `POST /auth/refresh` çağırın, yeni token-lə sorğunu təkrarlayın.
5. **Eyni anda yalnız BİR refresh sorğusu** göndərin (digər sorğular onun nəticəsini gözləsin). Refresh token hər istifadədə dəyişir.
6. Səhifə yenilənəndə (F5) token yaddaşdan silinir → tətbiq açılanda bir dəfə `/auth/refresh` çağırın.

---

## 6. "Donma" və "çökmə" qarşısında görülən tədbirlər

| Problem | Həll |
|---|---|
| Tutulmamış xəta serveri çökdürür | Express 5 async xətaları tutur + mərkəzi `errorHandler` + `uncaughtException`/`unhandledRejection` handler-ləri |
| DB gec qalxır | 5 dəfə retry (exponential backoff) |
| DB qopur | sorğular 503 `DB_UNAVAILABLE` alır, server işləməyə davam edir, Mongoose avtomatik yenidən qoşulur |
| Sorğu sonsuza qədər asılı qalır | `serverSelectionTimeoutMS`, `socketTimeoutMS`, `requestTimeout`, `headersTimeout` |
| Böyük sorğu yaddaşı doldurur | body limiti 100kb, `limit` maks. 100 |
| Şifrə hash-ləmə event loop-u bloklayır | bcryptjs-in async versiyası |
| Yavaş sorğular | index-lər, `.lean()`, paralel `Promise.all` |
| Brute-force / spam | rate limiting (ümumi + login üçün ayrıca) |
| Restart zamanı sorğular itir | graceful shutdown (SIGINT/SIGTERM) |
| ReDoS (regex hücumu) | axtarış mətni `escapeRegex` ilə təmizlənir, uzunluq 100 ilə məhduddur |

---

## 7. Production tövsiyələri

- Prosesi **PM2** və ya **Docker** (`restart: always`) ilə işlədin — fatal xətadan sonra avtomatik qalxsın.
- Bir neçə instansiya olarsa → rate limit üçün `rate-limit-redis`.
- `NODE_ENV=production`, Nginx arxasında `TRUST_PROXY=1`.
- Frontend başqa domendədirsə → `COOKIE_SAME_SITE=none` (HTTPS mütləqdir).
- MongoDB Atlas və ya replica set istifadə edin.