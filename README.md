# VoucherVault

Webapp zur Verwaltung von Gutscheinen — mit REST API, Erinnerungen und Restwert-Tracking.

> **Ziel:** Nie wieder Geld durch vergessene Gutscheine verlieren.

## Features

- 🎫 Gutscheine mit Code, PIN, Wert und Ablaufdatum verwalten
- 🔐 PINs werden AES-256 verschlüsselt gespeichert
- 💰 Restwert-Tracking für Teileinlösungen
- 🔔 Automatische Erinnerungen (30/7/1 Tage vor Ablauf)
- 📊 Übersicht über vermiedenen Wertverlust
- 🌓 Dark Mode
- 📱 REST API für spätere Mobile Apps

## Tech Stack

- **Backend**: NestJS + Prisma + PostgreSQL
- **Frontend**: Next.js 14 (App Router) + React Query + Tailwind
- **Queue/Jobs**: Redis (Reminder-Scheduler)
- **Auth**: JWT (bcrypt für Passwörter, AES-256 für PINs)
- **Container**: Docker Compose

## Schnellstart

### Linux / macOS

```bash
# 1. Repository klonen
git clone <your-repo>
cd voucher-app

# 2. Environment vorbereiten
cp .env.example .env

# 3. Secrets generieren
echo "JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')" >> .env
echo "ENCRYPTION_KEY=$(openssl rand -base64 32 | tr -d '\n')" >> .env
echo "POSTGRES_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=\n' | head -c 32)" >> .env

# 4. .env final prüfen — DATABASE_URL muss zum POSTGRES_PASSWORD passen!

# 5. Starten
docker compose up -d

# 6. Datenbank initialisieren
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx prisma db seed
```

### Windows (PowerShell)

```powershell
# 1. Repository klonen
git clone <your-repo>
cd voucher-app

# 2. Environment vorbereiten
Copy-Item .env.example .env

# 3. Secrets generieren
$jwt = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(64))
$enc = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$pgRaw = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
$pg = ($pgRaw -replace '[/+=]', '').Substring(0, 32)

Add-Content .env "JWT_SECRET=$jwt"
Add-Content .env "ENCRYPTION_KEY=$enc"
Add-Content .env "POSTGRES_PASSWORD=$pg"

# 4. .env final prüfen — DATABASE_URL muss zum POSTGRES_PASSWORD passen!

# 5. Starten
docker compose up -d

# 6. Datenbank initialisieren
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx prisma db seed
```

> Bei Windows muss `POSTGRES_PASSWORD` zusätzlich noch in die `DATABASE_URL` eingebaut werden — siehe [SETUP.md](docs/SETUP.md) für Details.

App läuft dann auf:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/api/docs

## 📖 Ausführliche Dokumentation

**[→ docs/SETUP.md](docs/SETUP.md)** — Komplette Anleitung:

- Sicherheits-Secrets generieren (`JWT_SECRET`, `ENCRYPTION_KEY`)
- Alle Installations-Szenarien (Docker, lokal, externer Postgres, bestehender Container)
- Datenbank-Schema anlegen, Migrationen, Seeding
- `DATABASE_URL` aus Einzelparametern bauen
- Backup-Strategien
- Updates ohne Datenverlust
- Troubleshooting

## API-Endpoints (Übersicht)

| Method | Endpoint | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Registrierung |
| POST | `/api/v1/auth/login` | Login → JWT |
| GET | `/api/v1/vouchers` | Alle Gutscheine |
| POST | `/api/v1/vouchers` | Gutschein anlegen |
| GET | `/api/v1/vouchers/:id` | Einzelner Gutschein (inkl. entschlüsseltem PIN) |
| PATCH | `/api/v1/vouchers/:id` | Gutschein aktualisieren |
| DELETE | `/api/v1/vouchers/:id` | Gutschein löschen (Soft Delete) |
| POST | `/api/v1/vouchers/:id/redeem` | Gutschein (teil-)einlösen |

Vollständige interaktive Dokumentation: http://localhost:3001/api/docs

## Sicherheit

- Passwörter: bcrypt (cost factor 12)
- PINs: AES-256-CBC verschlüsselt, Key in `.env`
- API: JWT Bearer Token mit konfigurierbarer Lebensdauer
- Rate Limiting: 100 Requests/min pro IP
- Soft Deletes: Daten werden nie hart gelöscht
- CORS: Nur konfigurierte Frontend-Origin erlaubt

## Projektstruktur

```
voucher-app/
├── backend/              # NestJS API
│   ├── prisma/
│   │   ├── schema.prisma # Datenbankschema
│   │   └── seed.ts       # Initial-Daten
│   └── src/
│       ├── auth/         # JWT + bcrypt Auth
│       ├── vouchers/     # Gutschein CRUD
│       ├── reminders/    # Cron-Job für Reminder
│       └── common/
│           ├── crypto/   # AES-256 für PINs
│           └── prisma/   # DB-Service
├── frontend/             # Next.js App
│   └── src/
│       ├── app/          # Routes (App Router)
│       ├── components/
│       └── hooks/        # React Query Hooks
├── docs/
│   └── SETUP.md          # Detaillierte Anleitung
├── docker-compose.yml
└── .env.example
```

## Entwicklung

Lokale Entwicklung ohne Docker (mit lokalem Postgres) — die `npm`-Befehle sind plattformübergreifend identisch:

```bash
# Backend
cd backend
npm install
# .env aus dem Hauptverzeichnis kopieren oder neu erstellen
# DATABASE_URL auf localhost setzen
npx prisma migrate dev
npx prisma db seed
npm run start:dev

# Frontend (zweites Terminal)
cd frontend
npm install
npm run dev
```

> **Linux/macOS-Tipp**: `cp ../.env.example .env` zum Kopieren der `.env`.
> **Windows-Tipp**: `Copy-Item ..\.env.example .env` (PowerShell) bzw. `copy ..\.env.example .env` (CMD).

Siehe [SETUP.md Szenario C](docs/SETUP.md#5-szenario-c-postgresql-ist-lokal-installiert) für Details.

## Lizenz

Open Source — Core-Features kostenlos. Premium-Features (OCR, Cloud-Sync, Push-Notifications) folgen.

## Mitwirken

Issues und Pull Requests willkommen.