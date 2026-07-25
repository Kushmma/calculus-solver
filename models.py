"""
models.py - Pydantic models for request/response validation and MongoDB documents.

This module contains all data models used throughout the application.
Following the principle of single responsibility, these models handle:
- Request validation
- Response formatting
- Database document structure
"""

from datetime import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, Field, ConfigDict
from bson import ObjectId


# ---------- Pydantic Models ----------

class SolveRequest(BaseModel):
    """Request model for the /api/solve endpoint."""
    expression: str = Field(..., description="Mathematical expression to solve")
    operation: str = Field(..., description="Operation to perform (derivative, integral, etc.)")
    variable: Optional[str] = Field("x", description="Variable of integration/differentiation")
    order: Optional[int] = Field(1, description="Order for derivatives (1, 2, 3, ...)")
    lower_bound: Optional[float] = Field(None, description="Lower bound for definite integrals")
    upper_bound: Optional[float] = Field(None, description="Upper bound for definite integrals")
    point: Optional[str] = Field(None, description="Point for limits (e.g., '0', 'inf')")
    direction: Optional[str] = Field("both", description="Direction for limits ('+', '-', 'both')")
    matrix_a: Optional[List[List[float]]] = Field(None, description="Matrix A for matrix operations")
    matrix_b: Optional[List[List[float]]] = Field(None, description="Matrix B for matrix operations")
    function: Optional[str] = Field(None, description="Function for transforms")
    variable2: Optional[str] = Field(None, description="Second variable for multi-variable operations")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "expression": "x**2 + 3*x + 2",
                "operation": "derivative",
                "variable": "x",
                "order": 1
            }
        }
    )


class SolveResponse(BaseModel):
    """Response model for the /api/solve endpoint."""
    success: bool = Field(..., description="Whether the operation was successful")
    expression: str = Field(..., description="Original expression")
    operation: str = Field(..., description="Operation performed")
    result: str = Field(..., description="Result in string format")
    latex: str = Field(..., description="LaTeX representation of the result")
    steps: List[str] = Field(default_factory=list, description="Step-by-step explanation")
    execution_time: str = Field(..., description="Execution time in seconds")
    timestamp: str = Field(..., description="ISO timestamp of the request")
    error: Optional[str] = Field(None, description="Error message if unsuccessful")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "success": True,
                "expression": "x**2 + 3*x + 2",
                "operation": "derivative",
                "result": "2*x + 3",
                "latex": "2x + 3",
                "steps": [
                    "Apply the power rule: d/dx[x^2] = 2x",
                    "Apply the power rule: d/dx[3x] = 3",
                    "The derivative of the constant 2 is 0",
                    "Combine terms: 2x + 3"
                ],
                "execution_time": "0.0012",
                "timestamp": "2024-01-01T00:00:00Z",
                "error": None
            }
        }
    )


class HistoryDocument(BaseModel):
    """MongoDB document model for calculation history."""
    id: Optional[str] = Field(None, alias="_id", description="MongoDB ObjectId")
    expression: str = Field(..., description="Mathematical expression")
    operation: str = Field(..., description="Operation performed")
    result: str = Field(..., description="Result in string format")
    latex: str = Field(..., description="LaTeX representation of the result")
    steps: List[str] = Field(default_factory=list, description="Step-by-step explanation")
    execution_time: str = Field(..., description="Execution time in seconds")
    timestamp: str = Field(..., description="ISO timestamp")
    success: bool = Field(..., description="Whether the operation was successful")
    error: Optional[str] = Field(None, description="Error message if unsuccessful")

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
    )

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for MongoDB insertion."""
        data = self.model_dump(by_alias=True)
        if "_id" in data and data["_id"]:
            data["_id"] = str(data["_id"])
        return data


class HistoryResponse(BaseModel):
    """Response model for the /api/history endpoint."""
    items: List[HistoryDocument] = Field(..., description="List of history items")
    total: int = Field(..., description="Total number of items")
    limit: int = Field(..., description="Items per page")
    skip: int = Field(..., description="Number of items skipped")


class HealthResponse(BaseModel):
    """Response model for the /api/health endpoint."""
    status: str = Field(..., description="Server status")
    database: str = Field(..., description="Database connection status")
    version: str = Field(..., description="API version")
    timestamp: str = Field(..., description="ISO timestamp")