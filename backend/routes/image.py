"""
FaithGuide AI - Image Generation Routes

Endpoints for generating Christian-themed images using DALL-E 3
with safety moderation.
"""

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.image_generator import generate_image, IMAGE_STYLE_PRESETS

router = APIRouter(prefix="/api/image", tags=["image"])


class ImageRequest(BaseModel):
    """Image generation request from the frontend."""
    prompt: str
    style: str = "classical_painting"
    size: str = "1024x1024"
    quality: str = "standard"


class ImageResponse(BaseModel):
    """Image generation response."""
    success: bool
    image_url: Optional[str] = None
    revised_prompt: Optional[str] = None
    error: Optional[str] = None


@router.post("/generate", response_model=ImageResponse)
async def create_image(request: ImageRequest):
    """
    Generate a Christian-themed image.
    
    Flow:
    1. Safety moderation check on prompt
    2. Enhance prompt with style preset
    3. Call DALL-E 3 API
    4. Return image URL
    
    Available styles:
    - classical_painting (default)
    - watercolor
    - stained_glass
    - modern_illustration
    - icon (Byzantine/Orthodox style)
    """
    # Validate style
    if request.style not in IMAGE_STYLE_PRESETS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid style. Must be one of: {list(IMAGE_STYLE_PRESETS.keys())}"
        )
    
    # Validate size
    valid_sizes = ["1024x1024", "1792x1024", "1024x1792"]
    if request.size not in valid_sizes:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid size. Must be one of: {valid_sizes}"
        )
    
    result = await generate_image(
        prompt=request.prompt,
        style=request.style,
        size=request.size,
        quality=request.quality,
    )
    
    return ImageResponse(
        success=result.success,
        image_url=result.image_url,
        revised_prompt=result.revised_prompt,
        error=result.error,
    )


@router.get("/styles")
async def get_styles():
    """Return available image generation styles."""
    return {
        key: {"name": key.replace("_", " ").title(), "description": desc[:80] + "..."}
        for key, desc in IMAGE_STYLE_PRESETS.items()
    }
