# NimbusDrive

Mini cloud file manager with folders, uploads, expiring share links, and AWS S3 with local fallback.

## Features

- User registration and JWT authentication
- Folder hierarchy and multipart file upload
- AWS S3 storage when configured; local `./server/uploads` fallback
- Share links with configurable expiry (1h–7d)
- Multi-page UI: dashboard, files, shares, settings

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Backend  | TypeScript, Express, Mongoose |
| Storage  | AWS S3 or local filesystem |
| Frontend | TypeScript, React, Vite, Tailwind CSS |
| Auth     | JWT                     |

## Ports

| Service | Port |
|---------|------|
| UI      | 5014 |
| API     | 6014 |

## Quick Start

```bash
cp .env.example .env
npm run install:all
npm run dev
```

- **UI:** http://localhost:5014
- **API:** http://localhost:6014

## Project Structure

```
NimbusDrive/
├── client/           # React file manager
├── server/           # Express API + storage
├── docker-compose.yml
└── package.json
```

## License

MIT
