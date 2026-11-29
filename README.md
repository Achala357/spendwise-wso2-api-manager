# SpendWise — Expense Tracker with WSO2 API Manager

A full-stack expense tracking application built with React, FastAPI, and SQLite, integrated with WSO2 API Manager for API management, OAuth 2.0 authentication, subscription management, and request throttling.


## Dashboard Preview

![SpendWise Dashboard](screenshots/dashboard.png)

## WSO2 API Manager Integration

### Published API

![WSO2 API Publisher](screenshots/wso2publisher.png)

### Application-Level Rate Limiting

The API was tested with a 10PerMin application
throttling policy.

![WSO2 Throttling Test](screenshots/throttlingtest.png)



## Features

- Add, view, and delete expenses
- Persistent expense storage using SQLite
- Spending summaries and category breakdowns
- Responsive React dashboard
- API management through WSO2 API Manager 4.7.0
- OAuth 2.0 Client Credentials authentication
- API subscription management and application-level throttling
- Automatic OAuth access-token retrieval and caching through a local Python proxy

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Python, FastAPI |
| Database | SQLite |
| API Management | WSO2 API Manager 4.7.0 |
| Authentication | OAuth 2.0 Client Credentials |
| Local API Proxy | FastAPI, HTTPX |

## System Architecture

```text
React Dashboard (5173)
        |
        v
Local Gateway Proxy (8001)
        |
        | OAuth 2.0 Bearer Token
        v
WSO2 API Gateway (8243)
        |
        v
FastAPI Backend (8000)
        |
        v
SQLite Database
```

The local proxy obtains OAuth access tokens using application credentials stored in environment variables. Requests are forwarded through the WSO2 API Gateway before reaching the expense-tracking backend.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/expenses` | Retrieve all expenses |
| POST | `/expenses` | Create an expense |
| DELETE | `/expenses/{expense_id}` | Delete an expense |
| GET | `/expenses/summary` | Retrieve spending summaries |

The backend also provides `/` and `/health` endpoints for basic application checks.

## Local Setup

### Prerequisites

- Python 3.10+
- Node.js and npm (compatible with the installed Vite version)
- Java JDK 21
- WSO2 API Manager 4.7.0

### 1. Install backend dependencies

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment and install dependencies:

```bash
python -m pip install -r requirements.txt
```

### 2. Configure WSO2

Before importing the OpenAPI specification, start the
FastAPI backend from the backend directory:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Start WSO2 API Manager and open the API Publisher at:

`https://localhost:9443/publisher`

Import the backend OpenAPI specification from:

`http://127.0.0.1:8000/openapi.json`

Configure:

- API name: `SpendWiseAPI`
- Context: `/spendwise`
- Version: `1.0.0`
- Backend endpoint: `http://127.0.0.1:8000`

Deploy the API to the Default gateway and publish it.

Through the Developer Portal, create a consumer application named `SpendWiseWebApp`, subscribe to the API, and configure OAuth 2.0 Client Credentials.

### 3. Configure local environment variables

Copy `backend/.env.example` to `backend/.env`.

Add your locally generated WSO2 Consumer Key and Consumer Secret.

Do not commit the `.env` file.

### 4. Start the backend

From the `backend` directory:

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

The SQLite database is initialized automatically on startup.

### 5. Start the gateway proxy

In a separate terminal, from the `backend` directory:

```bash
python -m uvicorn gateway_proxy:app --host 127.0.0.1 --port 8001 --reload
```

### 6. Start the React frontend

From the `frontend` directory:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## WSO2 Integration Testing

The following checks were completed against the local WSO2 API Gateway.

| Test | Observed Result |
|---|---|
| Valid OAuth access token | HTTP 200 |
| Request without credentials | HTTP 401 |
| Request with invalid credentials | HTTP 401 |
| Application quota enforcement | HTTP 429 |
| React requests routed through WSO2 | Successful |

For the throttling demonstration, the application used a `10PerMin` policy. A controlled 20-request test resulted in 13 successful requests and 7 throttled requests, demonstrating enforcement of the configured policy.

## Security and Limitations

This project demonstrates WSO2 API management in a local development environment.

- OAuth client credentials are stored in a local `.env` file, not in the React application.
- The gateway proxy is intended for local testing and does not authenticate individual users.
- The local development setup uses self-signed certificates and disables TLS certificate verification in the proxy.
- The FastAPI backend can be accessed directly on its development port, bypassing gateway controls.
- The application is not configured for production deployment.

A production deployment would require trusted TLS certificates, appropriate network isolation, user or service authentication, and additional security controls.

## Project Status

The expense-tracking application and local WSO2 integration are functional. Additional automated testing, production hardening, and deployment configuration are possible future improvements.
