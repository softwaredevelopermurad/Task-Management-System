# TaskFlow — Task Management System

Komandalar üçün layihə və tapşırıq idarəetmə sistemi: Kanban lövhəsi, rollar, şərhlər, son tarixlər və statistika.
Full-stack layihədir: **React + Redux Toolkit + Tailwind CSS** frontend və **Node.js + Express + MongoDB** REST API.

![Kanban lövhəsi](docs/screenshots/kanban.png)

## Xüsusiyyətlər

- **Giriş və təhlükəsizlik** — qeydiyyat, giriş, JWT access token + httpOnly cookie-də refresh token, token rotation, bütün cihazlardan çıxış
- **Layihələr** — yaratma, redaktə, arxivləmə, silmə; üzvlərin e-poçtla əlavə edilməsi
- **Rollar** — layihədə `owner` / `manager` / `member`, sistemdə `user` / `admin`
- **Kanban lövhəsi** — kartı sürüşdürəndə status dərhal dəyişir (optimistic update)
- **Tapşırıqlar** — status, prioritet, icraçı, son tarix, teqlər; filtr, axtarış, sıralama, səhifələmə
- **Şərhlər** — tapşırıqlara şərh yazma, redaktə, silmə
- **Dashboard** — mənim tapşırıqlarım, gecikənlər, yaxın 7 gündə bitənlər
- **Admin paneli** — istifadəçi rollarının və hesab aktivliyinin idarəsi
- **İşıqlı / qaranlıq tema** və mobil görünüş

## Skrinşotlar

| Ana səhifə | Tapşırıq detalları |
| --- | --- |
| ![Ana səhifə](docs/screenshots/dashboard.png) | ![Tapşırıq detalları](docs/screenshots/task-detail.png) |

<p align="center">
  <img src="docs/screenshots/mobile-dark.png" alt="Mobil görünüş, qaranlıq tema" width="300" />
</p>

## Texnologiyalar

| Frontend | Backend |
| --- | --- |
| React 19, Vite | Node.js, Express 5 |
| Redux Toolkit, RTK Query | MongoDB, Mongoose |
| React Router | JWT, bcrypt |
| Tailwind CSS 4 | Joi (validasiya) |
| | Pino (loglama), Helmet, rate limiting |

## Layihə strukturu

```
├── backend/
│   ├── config/         # .env yoxlaması, MongoDB bağlantısı, logger
│   ├── controllers/    # biznes məntiqi
│   ├── middleware/     # auth, validasiya, xəta idarəsi, rate limit
│   ├── models/         # Mongoose modelləri
│   ├── routers/        # API route-ları
│   ├── utils/          # köməkçilər və Joi validatorları
│   ├── scripts/        # ilk admini yaratmaq
│   ├── app.js
│   └── server.js       # giriş nöqtəsi
│
└── frontend/
    └── src/
        ├── api/        # RTK Query endpoint-ləri
        ├── store/      # Redux store
        ├── redux/      # auth və UI slice-ları
        ├── components/ # təkrar istifadə olunan komponentlər
        ├── pages/      # səhifələr
        ├── hooks/
        ├── utils/
        └── App.jsx     # route-lar
```

## Quraşdırma

### Tələblər

- [Node.js](https://nodejs.org/) 22 LTS və ya daha yeni
- [MongoDB](https://www.mongodb.com/try/download/community) (lokal) və ya [MongoDB Atlas](https://www.mongodb.com/atlas) (bulud)

### 1. Repozitoriyanı klonlayın

```bash
git clone https://github.com/<istifadəçi-adınız>/<repo-adı>.git
cd <repo-adı>
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

`.env` faylında `JWT_ACCESS_SECRET` üçün güclü təsadüfi dəyər yaradın:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Serveri işə salın:

```bash
npm run dev
```

Yoxlama: [http://localhost:5000/health](http://localhost:5000/health)

İlk admin istifadəçini yaratmaq üçün (istəyə bağlı):

```bash
npm run create-admin -- --email admin@example.com --password <güclü-şifrə> --name "Admin"
```

### 3. Frontend

Yeni terminalda:

```bash
cd frontend
npm install
npm run dev
```

Tətbiq: [http://localhost:5173](http://localhost:5173)

> Development zamanı Vite `/api` sorğularını avtomatik olaraq backend-ə (`localhost:5000`) yönləndirir, ona görə əlavə CORS ayarı lazım deyil.

## Mühit dəyişənləri (backend)

| Dəyişən | Təsvir | Default |
| --- | --- | --- |
| `MONGO_URI` | MongoDB bağlantı ünvanı | — (məcburi) |
| `JWT_ACCESS_SECRET` | Access token üçün gizli açar (min. 32 simvol) | — (məcburi) |
| `PORT` | Server portu | `5000` |
| `JWT_ACCESS_EXPIRES_IN` | Access token ömrü | `15m` |
| `REFRESH_TOKEN_EXPIRES_DAYS` | Refresh token ömrü (gün) | `7` |
| `CORS_ORIGINS` | İcazə verilən frontend ünvanları (vergüllə) | `http://localhost:5173` |
| `COOKIE_SAME_SITE` | `lax` / `strict` / `none` | `lax` |
| `RATE_LIMIT_MAX` | 15 dəqiqədə maksimum sorğu sayı | `300` |

Tam siyahı: [`backend/.env.example`](backend/.env.example)

## API

Bütün endpoint-lər `/api/v1` prefiksi ilə başlayır. 🔒 — giriş tələb olunur.

| Metod | Endpoint | Təsvir |
| --- | --- | --- |
| `POST` | `/auth/register` | Qeydiyyat |
| `POST` | `/auth/login` | Giriş |
| `POST` | `/auth/refresh` | Access token-i yeniləmək |
| `POST` | `/auth/logout` | Çıxış |
| `GET` | `/users/me` 🔒 | Profilim |
| `PATCH` | `/users/me/password` 🔒 | Şifrəni dəyişmək |
| `GET` `POST` | `/projects` 🔒 | Layihələr |
| `GET` `PATCH` `DELETE` | `/projects/:id` 🔒 | Bir layihə |
| `POST` | `/projects/:id/members` 🔒 | Üzv əlavə etmək |
| `GET` `POST` | `/tasks` 🔒 | Tapşırıqlar (filtr: `status`, `priority`, `assignee`, `search`, `overdue`...) |
| `GET` `PATCH` `DELETE` | `/tasks/:id` 🔒 | Bir tapşırıq |
| `GET` `POST` | `/tasks/:id/comments` 🔒 | Şərhlər |
| `GET` | `/dashboard` 🔒 | Ana səhifə statistikası |

Tam siyahı və nümunələr: [`backend/README.md`](backend/README.md)

## Təhlükəsizlik

- Şifrələr bcrypt ilə hash-lənir
- Access token yalnız yaddaşda saxlanılır, refresh token httpOnly cookie-dədir (XSS ilə oğurlanmır)
- Refresh token hər istifadədə dəyişir. Köhnə token yenidən gəlsə, istifadəçinin bütün sessiyaları ləğv olunur
- Bütün girişlər Joi ilə yoxlanılır, NoSQL injection-a qarşı qoruma var
- Helmet təhlükəsizlik başlıqları, rate limiting, sorğu ölçüsü limiti
- Graceful shutdown, timeout-lar və mərkəzi xəta idarəsi — server çökmür və donmur

## Lisenziya

[MIT](LICENSE)
