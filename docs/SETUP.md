# VoucherVault — Setup & Datenbank Anleitung

Ausführliche Anleitung für verschiedene Installationsszenarien, Datenbankkonfiguration und Sicherheits-Setup.

> **Plattform-Hinweis**: Alle Konsolen-Beispiele werden für **Linux/macOS** (Bash/Zsh) und **Windows** (PowerShell) gezeigt. Bei Windows werden zusätzlich Hinweise für CMD oder Git Bash gegeben, falls die Syntax abweicht.

---

## Inhaltsverzeichnis

1. [Voraussetzungen](#1-voraussetzungen)
2. [Sicherheits-Secrets generieren](#2-sicherheits-secrets-generieren)
3. [Szenario A: Alles per Docker Compose](#3-szenario-a-alles-per-docker-compose-empfohlen)
4. [Szenario B: PostgreSQL läuft bereits in einem Container](#4-szenario-b-postgresql-läuft-bereits-in-einem-container)
5. [Szenario C: PostgreSQL ist lokal installiert](#5-szenario-c-postgresql-ist-lokal-installiert)
6. [Szenario D: Externer/gehosteter PostgreSQL](#6-szenario-d-externergehosteter-postgresql)
7. [DATABASE_URL aus Einzelparametern bauen](#7-database_url-aus-einzelparametern-bauen)
8. [Schema anlegen, Migrationen, Seeding](#8-schema-anlegen-migrationen-seeding)
9. [Backups](#9-backups)
10. [Updates ohne Datenverlust](#10-updates-ohne-datenverlust)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Voraussetzungen

Je nach Szenario brauchst du unterschiedliche Tools:

| Szenario | Was muss installiert sein? |
|----------|---------------------------|
| A — alles via Docker | Docker + Docker Compose |
| B — Postgres-Container existiert | Docker, Node.js 20+ (für Backend lokal) |
| C — Postgres lokal | PostgreSQL 14+, Node.js 20+ |
| D — Postgres extern | Node.js 20+ (Backend lokal oder Docker) |

### Versionen prüfen

**Linux / macOS (Bash/Zsh):**

```bash
docker --version
docker compose version
node --version    # v20 oder höher
psql --version    # Postgres Client (Szenario C)
```

**Windows (PowerShell):**

```powershell
docker --version
docker compose version
node --version
psql --version
```

> Falls `psql` nicht gefunden wird unter Windows: Es liegt meist unter `C:\Program Files\PostgreSQL\<version>\bin\` und muss zum `PATH` hinzugefügt werden, oder du nutzt den vollständigen Pfad.

### Tool-Installation falls fehlend

**Linux (Debian/Ubuntu):**

```bash
# Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER  # Logout/Login danach!

# Node.js 20 via NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL Client
sudo apt install -y postgresql-client
```

**macOS (Homebrew):**

```bash
brew install --cask docker
brew install node@20 postgresql@16
```

**Windows:**

```powershell
# Docker Desktop von https://www.docker.com/products/docker-desktop/ installieren

# Node.js via winget
winget install OpenJS.NodeJS.LTS

# PostgreSQL via winget
winget install PostgreSQL.PostgreSQL
```

> Alternativ kannst du Chocolatey verwenden: `choco install nodejs-lts postgresql`.

---

## 2. Sicherheits-Secrets generieren

Bevor du irgendetwas startest, brauchst du **drei** sichere Werte in der `.env`. **Keine** davon im Klartext committen oder weitergeben.

### 2.1 `JWT_SECRET` — für Auth-Token

Der `JWT_SECRET` signiert die Login-Tokens. Wer ihn besitzt, kann gefälschte Tokens erstellen → also lang und zufällig wählen.

**Linux / macOS:**

```bash
openssl rand -base64 64
```

**Windows (PowerShell) — bevorzugt:**

```powershell
$bytes = New-Object byte[] 64
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

**Windows (PowerShell) — kompakte Variante:**

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(64))
```

> Das funktioniert in PowerShell 6+ (inkl. Windows 11). Für ältere PowerShell-Versionen die ausführliche Variante oben verwenden.

**Plattformunabhängig mit Node.js (überall gleich):**

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
```

**Plattformunabhängig mit Python:**

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

> Unter Windows heißt der Befehl meist nur `python` statt `python3`.

Beispiel-Output (alle Methoden):

```
xK9mPq2vNxR8tL5wYzA3bC7dE1fG4hJ6kM0nP9qR3sT5uV7wX9yZ1aB3cD5eF7gH+
ItKlMnOpQrStUvWxYz==
```

→ in `.env` einfügen:

```dotenv
JWT_SECRET=xK9mPq2vNxR8tL5wYzA3bC7dE1fG4hJ6kM0nP9qR3sT5uV7wX9yZ1aB3cD5eF7gH+ItKlMnOpQrStUvWxYz==
```

### 2.2 `ENCRYPTION_KEY` — für PIN-Verschlüsselung

Verschlüsselt die Gutschein-PINs in der Datenbank. **Wenn dieser Key verloren geht, sind alle PINs unrettbar verloren!**

Im Code (`crypto.service.ts`) wird der Key durch SHA-256 zu 32 Byte normalisiert, du kannst also einen beliebigen langen String nehmen — empfohlen mindestens 32 Zeichen.

**Linux / macOS:**

```bash
openssl rand -base64 32
```

**Windows (PowerShell):**

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

**Plattformunabhängig (Node.js):**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

→ in `.env`:

```dotenv
ENCRYPTION_KEY=4Qz9mPq2vNxR8tL5wYzA3bC7dE1fG4hJ
```

⚠️ **Wichtig:** Diesen Key mehrfach sichern (Passwortmanager + Offline-Backup). Geht er verloren, kannst du die Datenbank zwar weiter nutzen, aber alle gespeicherten PINs sind nicht mehr lesbar.

### 2.3 `POSTGRES_PASSWORD` — Datenbank-Passwort

**Linux / macOS:**

```bash
openssl rand -base64 24 | tr -d '/+=' | head -c 32
```

**Windows (PowerShell):**

```powershell
$raw = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
$raw -replace '[/+=]', '' | ForEach-Object { $_.Substring(0, [Math]::Min(32, $_.Length)) }
```

**Plattformunabhängig (Node.js):**

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64').replace(/[/+=]/g,'').slice(0,32))"
```

→ in `.env`:

```dotenv
POSTGRES_PASSWORD=K3jM7pQ9wXyZ2aB5cD8eF1gH4iJ6kL
```

⚠️ Keine Sonderzeichen wie `@`, `:`, `/`, `?`, `#`, `&` im Passwort verwenden — die müssen in der `DATABASE_URL` sonst URL-encoded werden und sorgen für Verwirrung.

### 2.4 Komplettes Generierungs-Skript

**Linux / macOS** — speichere als `generate-secrets.sh`:

```bash
#!/usr/bin/env bash
echo "# Generiert am $(date)"
echo "JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')"
echo "ENCRYPTION_KEY=$(openssl rand -base64 32 | tr -d '\n')"
echo "POSTGRES_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=\n' | head -c 32)"
```

Ausführen:

```bash
chmod +x generate-secrets.sh
./generate-secrets.sh >> .env
```

**Windows (PowerShell)** — speichere als `Generate-Secrets.ps1`:

```powershell
function New-RandomBase64 {
    param([int]$Bytes)
    $b = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes($Bytes)
    return [Convert]::ToBase64String($b)
}

"# Generiert am $(Get-Date)"
"JWT_SECRET=$(New-RandomBase64 -Bytes 64)"
"ENCRYPTION_KEY=$(New-RandomBase64 -Bytes 32)"
$pgPass = (New-RandomBase64 -Bytes 24) -replace '[/+=]', ''
"POSTGRES_PASSWORD=$($pgPass.Substring(0, [Math]::Min(32, $pgPass.Length)))"
```

Ausführen:

```powershell
# Falls Execution Policy es blockiert (einmalig):
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

.\Generate-Secrets.ps1 | Add-Content .env
```

> Nach Verwendung kannst du das Skript wieder löschen — die Secrets sind in `.env` gelandet.

---

## 3. Szenario A: Alles per Docker Compose (empfohlen)

Das ist der einfachste Weg — Docker startet PostgreSQL, Redis, Backend und Frontend zusammen.

### 3.1 `.env` erstellen

**Linux / macOS:**

```bash
cp .env.example .env
```

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**Windows (CMD):**

```cmd
copy .env.example .env
```

Dann mit den oben generierten Werten füllen. Die `DATABASE_URL` zeigt auf den **Container-Namen** `postgres`, nicht auf `localhost`:

```dotenv
POSTGRES_DB=voucherdb
POSTGRES_USER=voucher
POSTGRES_PASSWORD=DeinSicheresPasswort

# Innerhalb des Docker-Netzwerks: Hostname = Container-Name
DATABASE_URL=postgresql://voucher:DeinSicheresPasswort@postgres:5432/voucherdb

REDIS_URL=redis://redis:6379

JWT_SECRET=...
JWT_EXPIRES_IN=7d
ENCRYPTION_KEY=...

NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3.2 Starten

Diese Docker-Befehle sind auf allen Plattformen identisch:

```bash
docker compose up -d
```

Status prüfen:

```bash
docker compose ps
docker compose logs -f backend
```

> Auf Windows in PowerShell oder CMD funktionieren diese Befehle wortwörtlich genauso — `docker` ist plattformübergreifend.

### 3.3 Datenbank initialisieren

```bash
# Migrationen anwenden (erstellt das Schema)
docker compose exec backend npx prisma migrate deploy

# Optional: Seed-Daten (Provider, Kategorien)
docker compose exec backend npx prisma db seed
```

**Fertig.** App auf `http://localhost:3000`.

---

## 4. Szenario B: PostgreSQL läuft bereits in einem Container

Du hast schon einen Postgres-Container am Laufen (z.B. für andere Projekte) und willst keinen zweiten.

### 4.1 Datenbank und User in bestehendem Container anlegen

Zunächst Container-Namen ermitteln (alle Plattformen):

```bash
docker ps --filter "ancestor=postgres" --format "{{.Names}}"
```

Dann verbinden:

```bash
docker exec -it <postgres-container-name> psql -U postgres
```

Im Postgres-Prompt:

```sql
-- Datenbank erstellen
CREATE DATABASE voucherdb;

-- User mit Passwort anlegen
CREATE USER voucher WITH ENCRYPTED PASSWORD 'DeinSicheresPasswort';

-- Vollzugriff auf die Datenbank geben
GRANT ALL PRIVILEGES ON DATABASE voucherdb TO voucher;

-- Wichtig für Postgres 15+: auch Schema-Rechte
\c voucherdb
GRANT ALL ON SCHEMA public TO voucher;

-- Verlassen
\q
```

### 4.2 Docker-Netzwerk verbinden

Damit unser Backend-Container den bestehenden Postgres-Container erreicht, müssen sie im **selben Netzwerk** sein.

Netzwerk des bestehenden Containers ermitteln:

**Linux / macOS:**

```bash
docker inspect <postgres-container-name> | grep -A 10 Networks
```

**Windows (PowerShell):**

```powershell
docker inspect <postgres-container-name> | Select-String -Pattern "Networks" -Context 0,10
```

**Plattformunabhängig (mit `--format`):**

```bash
docker inspect --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}' <postgres-container-name>
```

Sagen wir, das Netzwerk heißt `shared_network`. Passe die `docker-compose.yml` an — entferne den `postgres`-Service und füge ein externes Netzwerk hinzu:

```yaml
services:
  backend:
    # ... bestehend ...
    networks:
      - shared_network
    # depends_on entfernen!

  frontend:
    # ... bestehend ...
    networks:
      - shared_network

networks:
  shared_network:
    external: true
```

### 4.3 `.env` anpassen

Hostname ist jetzt der **bestehende Container-Name** (nicht mehr `postgres`):

```dotenv
DATABASE_URL=postgresql://voucher:DeinSicheresPasswort@bestehender-postgres-container-name:5432/voucherdb
```

### 4.4 Starten

```bash
docker compose up -d backend frontend
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx prisma db seed
```

---

## 5. Szenario C: PostgreSQL ist lokal installiert

Klassisches Setup ohne Docker — Postgres läuft direkt auf der Maschine.

### 5.1 Datenbank und User anlegen

**Linux:**

```bash
sudo -u postgres psql
```

**macOS (Homebrew):**

```bash
psql postgres
```

**Windows (PowerShell oder CMD):**

```powershell
# Falls psql im PATH:
psql -U postgres

# Falls nicht im PATH (vollständiger Pfad):
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres
```

> Unter Windows wirst du nach dem Postgres-Admin-Passwort gefragt, das du bei der Installation gesetzt hast.

Im psql-Prompt (alle Plattformen):

```sql
CREATE DATABASE voucherdb;
CREATE USER voucher WITH ENCRYPTED PASSWORD 'DeinSicheresPasswort';
GRANT ALL PRIVILEGES ON DATABASE voucherdb TO voucher;

\c voucherdb
GRANT ALL ON SCHEMA public TO voucher;
\q
```

### 5.2 Verbindung testen

**Linux / macOS / Windows (PowerShell):**

```bash
psql -h localhost -U voucher -d voucherdb
```

Du wirst nach dem Passwort gefragt, dann solltest du im `voucherdb=>` Prompt landen. Mit `\q` verlassen.

### 5.3 `.env` für lokale Verbindung

Der Hostname ist jetzt `localhost`:

```dotenv
DATABASE_URL=postgresql://voucher:DeinSicheresPasswort@localhost:5432/voucherdb
REDIS_URL=redis://localhost:6379

JWT_SECRET=...
ENCRYPTION_KEY=...
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 5.4 Backend lokal starten

**Linux / macOS / Windows** (npm-Befehle sind plattformübergreifend identisch):

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

In einem zweiten Terminal das Frontend:

```bash
cd frontend
npm install
npm run dev
```

> **Windows-Hinweis**: Falls die Skripte mit `&&` aus der `package.json` Probleme machen (alte Versionen von cmd), nutze stattdessen PowerShell oder Git Bash.

---

## 6. Szenario D: Externer/gehosteter PostgreSQL

Du nutzt einen managed Service (Supabase, Neon, Railway, AWS RDS, DigitalOcean, etc.).

### 6.1 Connection String vom Provider holen

Die meisten Provider geben dir einen fertigen String:

```
postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require
```

### 6.2 `.env` setzen

```dotenv
# SSL ist bei externen Providern Pflicht!
DATABASE_URL=postgresql://user:pass@db.provider.com:5432/voucherdb?sslmode=require
```

### 6.3 Schema anlegen

Auf allen Plattformen identisch:

```bash
cd backend
npx prisma migrate deploy
npx prisma db seed
```

⚠️ Bei einigen Providern (Neon, Supabase Pooler) kann es zu Problemen mit Prisma's "shadow database" für Migrationen kommen. Falls ja: Migrationen lokal gegen eine lokale DB entwickeln und nur `migrate deploy` (nicht `migrate dev`) gegen den externen Server fahren.

---

## 7. `DATABASE_URL` aus Einzelparametern bauen

Frage: Macht es Sinn, die `DATABASE_URL` zur Laufzeit aus `DB_HOST`, `DB_PORT`, `DB_USER` etc. zusammenzubauen?

**Kurze Antwort: In den meisten Fällen nein, manchmal ja.**

### 7.1 Pro: Wann es Sinn macht

- Wenn du das Passwort aus einem **Secret Manager** (Vault, AWS Secrets Manager, Docker Secrets) lädst, das automatisch zur Laufzeit injected wird
- Wenn du **Sonderzeichen im Passwort** hast die URL-encoded werden müssten (kannst dir die manuelle Encodierung sparen)
- Bei **mehreren Umgebungen**, wo nur einzelne Werte sich unterscheiden
- Für bessere **Lesbarkeit** der `.env` (jeder Wert einzeln statt langer String)

### 7.2 Contra: Warum Prisma standardmäßig `DATABASE_URL` will

- Prisma CLI (`prisma migrate`, `prisma studio`) liest **direkt** die Env-Variable `DATABASE_URL` — wenn du sie zur Laufzeit baust, funktioniert die CLI nicht
- Ein zusätzlicher Indirektionsschritt für wenig Gewinn

### 7.3 Beste Lösung: Beides anbieten

Hier ein erweiterter `prisma.service.ts` der beide Wege unterstützt — wenn `DATABASE_URL` gesetzt ist wird sie verwendet, ansonsten aus Einzelparametern gebaut:

```typescript
// backend/src/common/prisma/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function buildDatabaseUrl(): string {
  // Wenn DATABASE_URL direkt gesetzt ist → verwenden
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  // Sonst aus Einzelparametern bauen
  const host = process.env.DB_HOST ?? 'localhost';
  const port = process.env.DB_PORT ?? '5432';
  const user = process.env.DB_USER;
  const pass = process.env.DB_PASSWORD;
  const db   = process.env.DB_NAME;
  const sslMode = process.env.DB_SSL === 'true' ? '?sslmode=require' : '';

  if (!user || !pass || !db) {
    throw new Error(
      'Datenbank nicht konfiguriert. Setze DATABASE_URL oder DB_USER, DB_PASSWORD und DB_NAME.',
    );
  }

  // Passwort URL-encoden — wichtig bei Sonderzeichen
  const encodedPass = encodeURIComponent(pass);

  return `postgresql://${user}:${encodedPass}@${host}:${port}/${db}${sslMode}`;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const url = buildDatabaseUrl();
    super({
      datasources: { db: { url } },
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Datenbankverbindung hergestellt');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

Damit funktioniert in `.env` **beides**:

**Variante 1 — direkt:**

```dotenv
DATABASE_URL=postgresql://voucher:pass@localhost:5432/voucherdb
```

**Variante 2 — Einzelparameter:**

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_USER=voucher
DB_PASSWORD=mein/komplexes@passwort!
DB_NAME=voucherdb
DB_SSL=false
```

### 7.4 Helper-Skript für Prisma CLI

⚠️ **Wichtig**: Prisma's `migrate` und `studio` Befehle lesen weiterhin nur `DATABASE_URL`. Hier ein Skript das aus Einzelparametern eine `DATABASE_URL` baut.

**Linux / macOS** — `scripts/build-db-url.sh`:

```bash
#!/usr/bin/env bash
ENCODED_PASS=$(node -e "console.log(encodeURIComponent('$DB_PASSWORD'))")
export DATABASE_URL="postgresql://$DB_USER:$ENCODED_PASS@$DB_HOST:$DB_PORT/$DB_NAME"
echo "DATABASE_URL gesetzt für: $DB_USER@$DB_HOST/$DB_NAME"
```

Aufruf:

```bash
source scripts/build-db-url.sh
npx prisma migrate deploy
```

**Windows (PowerShell)** — `scripts/Build-DbUrl.ps1`:

```powershell
$encodedPass = node -e "console.log(encodeURIComponent('$env:DB_PASSWORD'))"
$env:DATABASE_URL = "postgresql://$($env:DB_USER):$encodedPass@$($env:DB_HOST):$($env:DB_PORT)/$($env:DB_NAME)"
Write-Host "DATABASE_URL gesetzt für: $($env:DB_USER)@$($env:DB_HOST)/$($env:DB_NAME)"
```

Aufruf:

```powershell
.\scripts\Build-DbUrl.ps1
npx prisma migrate deploy
```

### 7.5 Empfehlung

Für unser Projekt schlage ich vor: **`DATABASE_URL` als primäre Methode** beibehalten, aber den Service so erweitern dass Einzelparameter als Fallback funktionieren. Das gibt dir Flexibilität ohne die Prisma-CLI zu brechen.

---

## 8. Schema anlegen, Migrationen, Seeding

### 8.1 Was ist eine Migration?

Eine Migration ist eine **versionierte Beschreibung** wie das Datenbankschema von Zustand A nach Zustand B kommt. Prisma generiert dafür SQL-Dateien.

```
backend/prisma/migrations/
  20260507_init/
    migration.sql       ← CREATE TABLE users (...);
  20260601_add_tags/
    migration.sql       ← ALTER TABLE vouchers ADD COLUMN tags...;
```

Die Datenbank merkt sich in der Tabelle `_prisma_migrations` welche Migrationen schon angewendet wurden.

### 8.2 Erste Migration erstellen (einmalig)

Auf dem Entwicklungsrechner — generiert die Migration aus dem `schema.prisma` (alle Plattformen identisch):

```bash
cd backend
npx prisma migrate dev --name init
```

Was passiert:

1. Prisma vergleicht `schema.prisma` mit dem aktuellen DB-Stand
2. Erstellt `prisma/migrations/<timestamp>_init/migration.sql`
3. Wendet das SQL auf die DB an
4. Generiert den TypeScript-Client (`@prisma/client`)

### 8.3 Migration auf Produktion anwenden

**Niemals** `migrate dev` in Produktion verwenden. Stattdessen:

```bash
npx prisma migrate deploy
```

Das wendet nur bereits vorhandene Migrationsdateien an — generiert keine neuen.

### 8.4 Schema ändern später

Workflow für Änderungen:

```bash
# 1. schema.prisma anpassen (z.B. neues Feld hinzufügen)

# 2. Migration generieren (auf Dev-Maschine)
npx prisma migrate dev --name add_voucher_tags
```

Generierte SQL-Datei reviewen:

**Linux / macOS:**

```bash
cat prisma/migrations/*_add_voucher_tags/migration.sql
```

**Windows (PowerShell):**

```powershell
Get-Content prisma\migrations\*_add_voucher_tags\migration.sql
```

**Windows (CMD):**

```cmd
type prisma\migrations\*_add_voucher_tags\migration.sql
```

Dann committen und deployen:

```bash
git add prisma/migrations
git commit -m "feat: voucher tags"
git push

# Auf Produktion (oder via CI):
npx prisma migrate deploy
```

### 8.5 Seeding

Seeding füllt die Datenbank mit Anfangsdaten (in unserem Fall: Provider und Kategorien).

```bash
npx prisma db seed
```

Idempotent — kann mehrfach ausgeführt werden ohne Duplikate (dank `upsert` in `seed.ts`).

### 8.6 Datenbank inspizieren

```bash
# Web-UI öffnet sich auf http://localhost:5555
npx prisma studio
```

Oder direkt mit psql (im Docker-Setup):

```bash
docker compose exec postgres psql -U voucher -d voucherdb
```

---

## 9. Backups

### 9.1 Manuelles Backup im Docker-Setup

**Linux / macOS:**

```bash
docker compose exec postgres pg_dump -U voucher voucherdb > backup_$(date +%Y%m%d_%H%M%S).sql
```

**Windows (PowerShell):**

```powershell
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
docker compose exec postgres pg_dump -U voucher voucherdb > "backup_$ts.sql"
```

**Windows (CMD):**

```cmd
for /f "tokens=2 delims==" %i in ('wmic os get localdatetime /value') do set dt=%i
set ts=%dt:~0,8%_%dt:~8,6%
docker compose exec postgres pg_dump -U voucher voucherdb > backup_%ts%.sql
```

### 9.2 Manuelles Backup bei lokalem Postgres

**Linux / macOS:**

```bash
pg_dump -h localhost -U voucher voucherdb > backup_$(date +%Y%m%d_%H%M%S).sql
```

**Windows (PowerShell):**

```powershell
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
pg_dump -h localhost -U voucher voucherdb > "backup_$ts.sql"
```

### 9.3 Verschlüsseltes Backup mit GPG

**Linux / macOS:**

```bash
docker compose exec postgres pg_dump -U voucher voucherdb \
  | gpg --symmetric --cipher-algo AES256 \
  > backup_$(date +%Y%m%d).sql.gpg
```

**Windows (PowerShell)** — vorausgesetzt GPG ist installiert (z.B. via Gpg4win):

```powershell
$ts = Get-Date -Format "yyyyMMdd"
docker compose exec postgres pg_dump -U voucher voucherdb |
  gpg --symmetric --cipher-algo AES256 > "backup_$ts.sql.gpg"
```

Wiederherstellen:

**Linux / macOS:**

```bash
gpg --decrypt backup_20260507.sql.gpg | docker compose exec -T postgres psql -U voucher voucherdb
```

**Windows (PowerShell):**

```powershell
gpg --decrypt backup_20260507.sql.gpg | docker compose exec -T postgres psql -U voucher voucherdb
```

### 9.4 Automatisches tägliches Backup

**Linux (Cron)** — in `/etc/cron.d/voucher-backup`:

```cron
0 3 * * * root cd /opt/voucher-app && docker compose exec -T postgres pg_dump -U voucher voucherdb | gzip > /backups/voucher_$(date +\%Y\%m\%d).sql.gz
```

Backups älter als 30 Tage löschen:

```bash
find /backups -name "voucher_*.sql.gz" -mtime +30 -delete
```

**macOS (launchd)** — komplexer, oder einfach Cron via `crontab -e` verwenden:

```bash
crontab -e
# Eintrag hinzufügen:
0 3 * * * cd /Users/du/voucher-app && /usr/local/bin/docker compose exec -T postgres pg_dump -U voucher voucherdb | gzip > /Users/du/backups/voucher_$(date +\%Y\%m\%d).sql.gz
```

**Windows (Task Scheduler)** — Skript erstellen `C:\voucher-app\backup.ps1`:

```powershell
$ts = Get-Date -Format "yyyyMMdd"
$backupDir = "C:\backups"
if (-not (Test-Path $backupDir)) { New-Item -ItemType Directory -Path $backupDir }

Set-Location C:\voucher-app
docker compose exec -T postgres pg_dump -U voucher voucherdb |
  Out-File -Encoding utf8 "$backupDir\voucher_$ts.sql"

# Komprimieren
Compress-Archive -Path "$backupDir\voucher_$ts.sql" -DestinationPath "$backupDir\voucher_$ts.zip"
Remove-Item "$backupDir\voucher_$ts.sql"

# Älter als 30 Tage löschen
Get-ChildItem $backupDir -Filter "voucher_*.zip" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
  Remove-Item
```

Dann in der Aufgabenplanung (`taskschd.msc`) einen täglichen Trigger anlegen:

```powershell
# Per Skript registrieren:
$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument '-NoProfile -ExecutionPolicy Bypass -File C:\voucher-app\backup.ps1'
$trigger = New-ScheduledTaskTrigger -Daily -At 3am
Register-ScheduledTask -TaskName "VoucherVault Backup" -Action $action -Trigger $trigger -RunLevel Highest
```

### 9.5 Wichtig: Verschlüsselungs-Key separat sichern

Backups der Datenbank enthalten die **verschlüsselten** PINs. Ohne den `ENCRYPTION_KEY` aus der `.env` sind die unbrauchbar. Sichere den Key getrennt vom Backup:

- Passwortmanager (1Password, Bitwarden)
- Offline auf USB-Stick
- Bei mehreren vertrauenswürdigen Personen

---

## 10. Updates ohne Datenverlust

Goldene Regel: **Migrationen sind additiv**. Nie destruktive Änderungen ohne Backup.

### 10.1 Standard-Update-Prozess

**Linux / macOS:**

```bash
# 1. Backup machen!
docker compose exec postgres pg_dump -U voucher voucherdb > pre_update_backup.sql

# 2. Code pullen
git pull

# 3. Neue Container bauen
docker compose build

# 4. Container neu starten
docker compose up -d

# 5. Migrationen ausführen
docker compose exec backend npx prisma migrate deploy
```

**Windows (PowerShell):**

```powershell
# 1. Backup machen!
docker compose exec postgres pg_dump -U voucher voucherdb > pre_update_backup.sql

# 2. Code pullen
git pull

# 3. Neue Container bauen
docker compose build

# 4. Container neu starten
docker compose up -d

# 5. Migrationen ausführen
docker compose exec backend npx prisma migrate deploy
```

### 10.2 Rollback bei Problemen

**Linux / macOS:**

```bash
# Container stoppen
docker compose down

# Backup einspielen
docker compose up -d postgres
docker compose exec -T postgres psql -U voucher voucherdb < pre_update_backup.sql

# Alten Code-Stand auschecken
git checkout <vorheriger-commit>

# Wieder hochfahren
docker compose up -d
```

**Windows (PowerShell)** — der zentrale Unterschied ist die Pipe von einer Datei in `psql`, was in PowerShell anders funktioniert:

```powershell
# Container stoppen
docker compose down

# Backup einspielen — Get-Content in psql pipen
docker compose up -d postgres

# Variante 1: Inhalt durch Pipeline weiterreichen
Get-Content pre_update_backup.sql | docker compose exec -T postgres psql -U voucher voucherdb

# Variante 2: cmd /c Workaround mit < Operator
cmd /c "docker compose exec -T postgres psql -U voucher voucherdb < pre_update_backup.sql"

# Alten Code-Stand auschecken
git checkout <vorheriger-commit>

# Wieder hochfahren
docker compose up -d
```

> **Wichtiger PowerShell-Hinweis**: Der `<` Operator zur Eingabe-Umleitung gibt es in PowerShell **nicht**. Entweder die Pipeline mit `Get-Content` nutzen, oder über `cmd /c "..."` den klassischen CMD-Befehl ausführen.

---

## 11. Troubleshooting

### `Connection refused` beim Start

→ Postgres läuft noch nicht. Prüfen:

```bash
docker compose logs postgres
```

Im Docker-Compose ist ein `healthcheck` definiert, der dafür sorgt dass Backend erst startet wenn Postgres bereit ist.

### `password authentication failed for user "voucher"`

→ `POSTGRES_PASSWORD` und das Passwort in `DATABASE_URL` stimmen nicht überein. **Wichtig:** Wenn du das Passwort später änderst, musst du das Volume `./data/postgres` löschen — Postgres setzt das Passwort nur beim ersten Start aus den Env-Variablen!

**Linux / macOS:**

```bash
docker compose down
rm -rf ./data/postgres
docker compose up -d
```

**Windows (PowerShell):**

```powershell
docker compose down
Remove-Item -Recurse -Force .\data\postgres
docker compose up -d
```

### `Error: P1001: Can't reach database server`

→ Hostname falsch. In Docker-Container ist es **nicht** `localhost`, sondern der Service-Name (`postgres`). Bei lokalem Backend gegen Docker-Postgres: `localhost` (Port wird gemappt).

### `relation "users" does not exist`

→ Migrationen wurden nicht angewendet:

```bash
docker compose exec backend npx prisma migrate deploy
```

### Sonderzeichen im Passwort verursachen Fehler

→ URL-encoden! `@` → `%40`, `:` → `%3A`, `/` → `%2F`, `#` → `%23`

**Linux / macOS / Windows (Node.js):**

```bash
node -e "console.log(encodeURIComponent('mein@passwort:test'))"
# Ausgabe: mein%40passwort%3Atest
```

**Windows (PowerShell native):**

```powershell
Add-Type -AssemblyName System.Web
[System.Web.HttpUtility]::UrlEncode('mein@passwort:test')
```

Oder einfacher: Sonderzeichen vermeiden.

### `ENCRYPTION_KEY` ändern — was passiert?

⚠️ **Alle existierenden PINs werden unlesbar.** Der Code im `crypto.service.ts` SHA-256-hashed den Raw-Key zu 32 Bytes — bei einem anderen Raw-Key sind alle bisher verschlüsselten Werte unentschlüsselbar. Wenn du den Key wechseln musst:

1. Mit altem Key alle PINs entschlüsseln und exportieren
2. `ENCRYPTION_KEY` ändern
3. PINs mit neuem Key wieder verschlüsseln und einspielen

(Ein Migrations-Skript dafür kann ich auf Wunsch ergänzen.)

### Windows: `npm` Befehle scheitern oder hängen

→ Häufige Ursache: Pfade mit Leerzeichen oder Berechtigungsprobleme. Lösung:

```powershell
# Cache leeren
npm cache clean --force

# Rechte für npm-Verzeichnis prüfen
icacls $env:APPDATA\npm
```

→ Falls weiterhin Probleme: PowerShell als Administrator ausführen oder zu **Git Bash** wechseln (kommt mit Git for Windows mit und verhält sich wie Linux/macOS Bash).

### Windows: Docker-Befehle erkennen Pfade nicht

→ Docker Desktop unter Windows verwendet WSL2 — Pfade müssen das Linux-Format haben:

```powershell
# Funktioniert NICHT (Windows-Pfad):
docker run -v C:\data:/data ...

# Funktioniert (von Docker Desktop konvertiert):
docker run -v /c/data:/data ...

# Oder mit Volume-Namen statt Pfad:
docker run -v voucher_data:/data ...
```

In `docker-compose.yml` werden relative Pfade wie `./data/postgres` automatisch korrekt konvertiert.

---

## Schnell-Referenz: `.env` Beispiele

### Lokales Docker-Compose-Setup

```dotenv
POSTGRES_DB=voucherdb
POSTGRES_USER=voucher
POSTGRES_PASSWORD=K3jM7pQ9wXyZ2aB5cD8eF1gH

DATABASE_URL=postgresql://voucher:K3jM7pQ9wXyZ2aB5cD8eF1gH@postgres:5432/voucherdb
REDIS_URL=redis://redis:6379

JWT_SECRET=xK9mPq2vNxR8tL5wYzA3bC7dE1fG4hJ6kM0nP9qR3sT5uV7wX9yZ1aB3cD5eF7gH+ItKlMnOpQrStUvWxYz==
JWT_EXPIRES_IN=7d
ENCRYPTION_KEY=4Qz9mPq2vNxR8tL5wYzA3bC7dE1fG4hJ

NEXT_PUBLIC_API_URL=http://localhost:3001
NODE_ENV=production
```

### Lokale Entwicklung (Postgres lokal installiert)

```dotenv
DATABASE_URL=postgresql://voucher:K3jM7pQ9wXyZ2aB5cD8eF1gH@localhost:5432/voucherdb
REDIS_URL=redis://localhost:6379
JWT_SECRET=...
ENCRYPTION_KEY=...
NEXT_PUBLIC_API_URL=http://localhost:3001
NODE_ENV=development
```

### Externer Postgres mit SSL

```dotenv
DATABASE_URL=postgresql://user:pass@db.provider.com:5432/voucherdb?sslmode=require
REDIS_URL=redis://localhost:6379
JWT_SECRET=...
ENCRYPTION_KEY=...
NEXT_PUBLIC_API_URL=https://voucher.example.com
NODE_ENV=production
```