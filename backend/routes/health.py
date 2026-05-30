"""
FaithGuide AI - Health Check Routes

Simple health and readiness endpoints for monitoring.
"""

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/api/health")
async def health_check():
    """Basic health check endpoint."""
    return {
        "status": "healthy",
        "service": "FaithGuide AI",
        "version": "1.0.0",
    }


@router.get("/api/health/ready")
async def readiness_check():
    """
    Readiness check — verifies all services are initialized.
    """
    from routes.chat import scripture_retriever, memory_manager
    
    return {
        "status": "ready",
        "services": {
            "scripture_retriever": scripture_retriever is not None,
            "memory_manager": memory_manager is not None,
        },
    }
