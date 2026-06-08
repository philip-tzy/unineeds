# UniNeeds

UniNeeds adalah marketplace kampus untuk transaksi barang antara buyer dan seller. MVP berfokus pada katalog produk, cart, checkout satu seller, pembayaran manual dengan upload bukti transfer, verifikasi seller, status order, dan konfirmasi barang diterima.

## Tech Stack

- Frontend: React JavaScript dengan Vite
- Backend: FastAPI Python
- Database: MySQL
- ORM: SQLAlchemy
- Schema validation: Pydantic
- Authentication: JWT-based authentication
- API style: REST API

## Struktur Project

```text
unineeds/
  frontend/
  backend/
  docs/
```

## Backend

```text
backend/
  app/
    main.py
    core/
      config.py
      database.py
      security.py
    models/
    schemas/
    routers/
    services/
    utils/
    migrations/
  requirements.txt
  .env.example
```

### Menjalankan Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

API health check tersedia di:

```text
GET http://localhost:8000/api/v1/health
```

## Frontend

```text
frontend/
  src/
    api/
    components/
    context/
    pages/
    routes/
    utils/
  .env.example
```

### Menjalankan Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Default frontend akan membaca backend dari `VITE_API_BASE_URL`.

## Roadmap Bertahap

1. Setup project, environment, koneksi database, dan health check.
2. Authentication JWT untuk register/login buyer dan seller.
3. Model database inti dan migration awal.
4. Seller product management.
5. Buyer catalog, cart, dan checkout satu seller.
6. Upload bukti pembayaran dan flow status order.

