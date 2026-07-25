"""
main.py - FastAPI application entry point.

This module contains the main FastAPI application with all endpoints,
database connections, and error handling.
"""

import os
import asyncio
from datetime import datetime
from typing import Optional, List
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConnectionFailure
from dotenv import load_dotenv

from .models import (
    SolveRequest, SolveResponse, HealthResponse,
    HistoryResponse, HistoryDocument
)
from .solver import get_solver

# Load environment variables
load_dotenv()

# ---------- Configuration ----------
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "calculus_solver")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")
API_VERSION = "1.0.0"


# ---------- Database Connection ----------
class Database:
    """Database connection manager."""
    
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
        self.collection = None
    
    async def connect(self):
        """Connect to MongoDB."""
        try:
            self.client = AsyncIOMotorClient(MONGODB_URL)
            self.db = self.client[MONGODB_DB]
            self.collection = self.db["history"]
            
            # Create indexes
            await self.collection.create_index("timestamp")
            await self.collection.create_index("operation")
            await self.collection.create_index("expression")
            
            # Verify connection
            await self.client.admin.command('ping')
            print(f"✓ Connected to MongoDB at {MONGODB_URL}")
        except ConnectionFailure as e:
            print(f"✗ Failed to connect to MongoDB: {e}")
            raise
    
    async def disconnect(self):
        """Disconnect from MongoDB."""
        if self.client:
            self.client.close()
            print("✓ Disconnected from MongoDB")
    
    async def save_history(self, data: dict) -> str:
        """Save calculation to history."""
        if not self.collection:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database not connected"
            )
        
        # Ensure timestamp is set
        if "timestamp" not in data:
            data["timestamp"] = datetime.utcnow().isoformat()
        
        result = await self.collection.insert_one(data)
        return str(result.inserted_id)
    
    async def get_history(self, skip: int = 0, limit: int = 20,
                          operation: Optional[str] = None,
                          search: Optional[str] = None) -> tuple:
        """Get history with pagination and filtering."""
        if not self.collection:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database not connected"
            )
        
        # Build query
        query = {}
        if operation:
            query["operation"] = operation
        if search:
            query["$or"] = [
                {"expression": {"$regex": search, "$options": "i"}},
                {"result": {"$regex": search, "$options": "i"}}
            ]
        
        # Execute query
        cursor = self.collection.find(query).sort("timestamp", -1).skip(skip).limit(limit)
        items = await cursor.to_list(length=limit)
        
        # Convert ObjectId to string
        for item in items:
            if "_id" in item:
                item["id"] = str(item.pop("_id"))
        
        # Get total count
        total = await self.collection.count_documents(query)
        
        return items, total
    
    async def clear_history(self) -> int:
        """Clear all history."""
        if not self.collection:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database not connected"
            )
        
        result = await self.collection.delete_many({})
        return result.deleted_count


# Global database instance
db = Database()


# ---------- Lifespan Manager ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle startup and shutdown events."""
    # Startup
    print("🚀 Starting Calculus Solver API...")
    await db.connect()
    print(f"📚 API Version: {API_VERSION}")
    print(f"📊 Database: {MONGODB_DB}")
    yield
    # Shutdown
    await db.disconnect()
    print("👋 Shutting down...")


# ---------- FastAPI Application ----------
app = FastAPI(
    title="Calculus Solver API",
    description="A powerful API for solving calculus problems using SymPy",
    version=API_VERSION,
    lifespan=lifespan
)

# ---------- CORS Configuration ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Health Check ----------
@app.get("/api/health", response_model=HealthResponse)
async def health_check():
    """Check if the API is healthy."""
    try:
        # Check database connection
        await db.client.admin.command('ping')
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    
    return HealthResponse(
        status="running" if db_status == "connected" else "degraded",
        database=db_status,
        version=API_VERSION,
        timestamp=datetime.utcnow().isoformat()
    )


# ---------- Solve Endpoint ----------
@app.post("/api/solve", response_model=SolveResponse)
async def solve_problem(request: SolveRequest):
    """
    Solve a mathematical problem using the specified operation.
    
    Supported operations:
    - simplify: Simplify an expression
    - derivative: Compute derivative
    - integral: Compute integral (definite or indefinite)
    - limit: Compute limit
    - solve: Solve equation
    - expand: Expand expression
    - factor: Factor expression
    - series: Taylor series expansion
    - laplace: Laplace transform
    - inverse_laplace: Inverse Laplace transform
    - fourier: Fourier transform
    - inverse_fourier: Inverse Fourier transform
    - jacobian: Jacobian matrix
    - hessian: Hessian matrix
    - ode: Solve ODE
    - partial_derivative: Partial derivative
    """
    try:
        # Get solver instance
        solver = get_solver()
        
        # Map operation to solver method
        operation_map = {
            "simplify": lambda: solver.simplify_expr(request.expression),
            "derivative": lambda: solver.derivative(
                request.expression,
                request.variable or "x",
                request.order or 1
            ),
            "integral": lambda: solver.integral(
                request.expression,
                request.variable or "x",
                request.lower_bound,
                request.upper_bound
            ),
            "limit": lambda: solver.limit(
                request.expression,
                request.variable or "x",
                request.point or "0",
                request.direction or "both"
            ),
            "solve": lambda: solver.solve_equation(
                request.expression,
                request.variable or "x"
            ),
            "expand": lambda: solver.expand_expr(request.expression),
            "factor": lambda: solver.factor_expr(request.expression),
            "series": lambda: solver.series_expansion(
                request.expression,
                request.variable or "x",
                request.point or "0",
                request.order or 6
            ),
            "laplace": lambda: solver.laplace_transform(
                request.expression,
                request.variable or "t"
            ),
            "inverse_laplace": lambda: solver.inverse_laplace_transform(
                request.expression
            ),
            "fourier": lambda: solver.fourier_transform(
                request.expression,
                request.variable or "t"
            ),
            "inverse_fourier": lambda: solver.inverse_fourier_transform(
                request.expression
            ),
            "jacobian": lambda: solver.jacobian_matrix(
                [request.expression],
                [request.variable or "x"]
            ),
            "hessian": lambda: solver.hessian_matrix(
                request.expression,
                [request.variable or "x"]
            ),
            "ode": lambda: solver.solve_ode(
                request.expression,
                request.variable or "x",
                request.function or "y"
            ),
            "partial_derivative": lambda: solver.partial_derivative(
                request.expression,
                request.variable or "x",
                request.order or 1
            ),
        }
        
        # Execute the operation
        if request.operation not in operation_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported operation: {request.operation}"
            )
        
        result = operation_map[request.operation]()
        
        # Prepare response
        response = SolveResponse(
            success=result.get("success", False),
            expression=request.expression,
            operation=request.operation,
            result=result.get("result", ""),
            latex=result.get("latex", ""),
            steps=result.get("steps", []),
            execution_time=result.get("execution_time", "0.0000"),
            timestamp=datetime.utcnow().isoformat(),
            error=result.get("error")
        )
        
        # Save to history if successful
        if response.success:
            history_doc = {
                "expression": response.expression,
                "operation": response.operation,
                "result": response.result,
                "latex": response.latex,
                "steps": response.steps,
                "execution_time": response.execution_time,
                "timestamp": response.timestamp,
                "success": response.success,
                "error": response.error
            }
            await db.save_history(history_doc)
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        # Return error response
        return SolveResponse(
            success=False,
            expression=request.expression,
            operation=request.operation,
            result="",
            latex="",
            steps=[],
            execution_time="0.0000",
            timestamp=datetime.utcnow().isoformat(),
            error=f"An error occurred: {str(e)}"
        )


# ---------- History Endpoints ----------
@app.get("/api/history", response_model=HistoryResponse)
async def get_history(
    skip: int = Query(0, ge=0, description="Number of items to skip"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    operation: Optional[str] = Query(None, description="Filter by operation"),
    search: Optional[str] = Query(None, description="Search in expression and result")
):
    """
    Get calculation history with pagination and filtering.
    """
    try:
        items, total = await db.get_history(skip, limit, operation, search)
        
        return HistoryResponse(
            items=[HistoryDocument(**item) for item in items],
            total=total,
            limit=limit,
            skip=skip
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch history: {str(e)}"
        )


@app.delete("/api/history")
async def clear_history():
    """
    Clear all calculation history.
    """
    try:
        deleted_count = await db.clear_history()
        return {
            "success": True,
            "deleted_count": deleted_count,
            "message": f"Deleted {deleted_count} history items"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to clear history: {str(e)}"
        )


# ---------- Root Endpoint ----------
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "name": "Calculus Solver API",
        "version": API_VERSION,
        "status": "running",
        "endpoints": {
            "health": "/api/health",
            "solve": "/api/solve (POST)",
            "history": "/api/history (GET, DELETE)",
            "documentation": "/docs"
        }
    }


# ---------- Exception Handlers ----------
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    """Handle HTTP exceptions."""
    return {
        "success": False,
        "error": exc.detail,
        "status_code": exc.status_code
    }


@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Handle general exceptions."""
    return {
        "success": False,
        "error": f"Internal server error: {str(exc)}",
        "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR
    }