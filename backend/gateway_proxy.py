
import os
import time

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

load_dotenv()

CLIENT_ID = os.getenv("WSO2_CLIENT_ID")
CLIENT_SECRET = os.getenv("WSO2_CLIENT_SECRET")

TOKEN_URL = "https://localhost:9443/oauth2/token"
GATEWAY_URL = "https://localhost:8243/spendwise/1.0.0"

if not CLIENT_ID or not CLIENT_SECRET:
    raise RuntimeError("Missing WSO2 credentials in .env")

app = FastAPI(title="SpendWise Local Gateway Proxy")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)

cached_token = None
token_expires_at = 0


async def get_access_token():
    global cached_token, token_expires_at

    if cached_token and time.monotonic() < token_expires_at:
        return cached_token

    async with httpx.AsyncClient(
        verify=False,
        timeout=15
    ) as client:
        response = await client.post(
            TOKEN_URL,
            data={"grant_type": "client_credentials"},
            auth=(CLIENT_ID, CLIENT_SECRET),
        )

        response.raise_for_status()
        token_data = response.json()

    cached_token = token_data["access_token"]
    expires_in = int(token_data.get("expires_in", 3600))

    token_expires_at = time.monotonic() + max(
        0, expires_in - 60
    )

    return cached_token


@app.api_route(
    "/api/expenses",
    methods=["GET", "POST"]
)
@app.api_route(
    "/api/expenses/summary",
    methods=["GET"]
)
@app.api_route(
    "/api/expenses/{expense_id}",
    methods=["DELETE"]
)
async def forward_request(
    request: Request,
    expense_id: int | None = None
):
    try:
        token = await get_access_token()

        path = request.url.path.removeprefix("/api")
        target_url = f"{GATEWAY_URL}{path}"

        headers = {
            "Authorization": f"Bearer {token}"
        }

        if request.method == "POST":
            headers["Content-Type"] = "application/json"

        async with httpx.AsyncClient(
            verify=False,
            timeout=30
        ) as client:
            response = await client.request(
                method=request.method,
                url=target_url,
                headers=headers,
                content=await request.body(),
            )

        return Response(
            content=response.content,
            status_code=response.status_code,
            media_type=response.headers.get(
                "content-type", "application/json"
            ),
        )

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Unable to communicate with WSO2"
        )
