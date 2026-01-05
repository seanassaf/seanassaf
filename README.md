# Tempo Wallet Application

A Google account-connected wallet application for Tempo testnet that enables seamless payments and transfers.

## Features

- **Google OAuth Authentication**: Connect your Google account to create and manage your wallet
- **Wallet Management**: Automatic wallet creation on Tempo testnet
- **Send Payments**: Transfer funds using wallet addresses or saved contact names
- **Receive Payments**: Generate wallet addresses and QR codes for receiving funds
- **Bulk Payments**: Upload CSV files with multiple recipients and amounts, review in a dashboard, and execute batch transactions
- **Contact Management**: Save and manage recipient wallet addresses with friendly names

## Tempo Testnet Details

- **Chain ID**: 42429
- **RPC URL**: https://rpc.testnet.tempo.xyz
- **Network Type**: EVM-compatible Layer 1
- **Gas Fees**: Paid in stablecoins (no native gas token)
- **Transaction Cost**: Sub-millidollar (<$0.001)
- **Finality**: Sub-second

## Project Structure

```
tempo-wallet-app/
├── frontend/          # React + TypeScript + Vite
├── backend/           # Node.js + Express + TypeScript
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL
- Google OAuth credentials

### Installation

1. Install dependencies:
```bash
npm run install:all
```

2. Set up environment variables (see backend/.env.example and frontend/.env.example)

3. Run database migrations:
```bash
npm run migrate --workspace=backend
```

4. Start development servers:
```bash
npm run dev
```

The frontend will be available at http://localhost:5173 and the backend at http://localhost:3000.

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://user:password@localhost:5432/tempo_wallet
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
JWT_SECRET=your_jwt_secret
ENCRYPTION_KEY=your_encryption_key
TEMPO_RPC_URL=https://rpc.testnet.tempo.xyz
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

## Sources

- [Tempo Testnet RPC URL & devtools | Alchemy](https://www.alchemy.com/rpc/tempo-testnet)
- [Connect to the Network - Documentation ⋅ Tempo](https://docs.tempo.xyz/quickstart/connection-details)
- [Tempo: the blockchain designed for payments](https://tempo.xyz/)
