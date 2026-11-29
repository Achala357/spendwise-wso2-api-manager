
from decimal import Decimal
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from database import get_connection, initialize_database

from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="Expense Tracker API",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)

class ExpenseCreate(BaseModel):
    title: str = Field(min_length=1)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    category: str = Field(min_length=1)


@app.get("/")
def home():
    return {"message": "Expense Tracker API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/expenses", status_code=201)
def add_expense(expense: ExpenseCreate):
    amount_cents = int(expense.amount * 100)

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO expenses (title, amount_cents, category)
            VALUES (?, ?, ?)
            """,
            (expense.title, amount_cents, expense.category)
        )

        connection.commit()

        expense_id = cursor.lastrowid

        return {
            "id": expense_id,
            "title": expense.title,
            "amount": f"{expense.amount:.2f}",
            "category": expense.category
        }
    finally:
        connection.close()


@app.get("/expenses")
def get_expenses():
    connection = get_connection()

    try:
        rows = connection.execute(
            "SELECT id, title, amount_cents, category FROM expenses ORDER BY id"
        ).fetchall()

        return [
            {
                "id": row["id"],
                "title": row["title"],
                "amount": f'{Decimal(row["amount_cents"]) / 100:.2f}',
                "category": row["category"]
            }
            for row in rows
        ]
    finally:
        connection.close()



@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int):
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM expenses WHERE id = ?",
            (expense_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Expense not found"
            )

        connection.commit()

        return {"message": "Expense deleted successfully"}

    finally:
        connection.close()


@app.get("/expenses/summary")
def get_expense_summary():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                category,
                SUM(amount_cents) AS total_cents,
                COUNT(*) AS expense_count
            FROM expenses
            GROUP BY category
            ORDER BY category
        """).fetchall()

        categories = []
        total_cents = 0
        total_count = 0

        for row in rows:
            category_total = row["total_cents"]
            category_count = row["expense_count"]

            total_cents += category_total
            total_count += category_count

            categories.append({
                "category": row["category"],
                "total": f"{Decimal(category_total) / 100:.2f}",
                "count": category_count
            })

        return {
            "total_spending": f"{Decimal(total_cents) / 100:.2f}",
            "expense_count": total_count,
            "categories": categories
        }

    finally:
        connection.close()