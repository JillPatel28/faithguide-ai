"""
FaithGuide AI - Image Generator Service

Generates Christian-themed images using the OpenAI Images API (DALL-E 3).
Includes safety checks specific to religious imagery before calling the API.
"""

import os
from typing import Optional
from dataclasses import dataclass

from openai import AsyncOpenAI

from services.moderation import moderate_image_prompt, ModerationResult, REFUSAL_MESSAGE


@dataclass
class ImageResult:
    """Result of an image generation request."""
    success: bool
    image_url: Optional[str] = None
    revised_prompt: Optional[str] = None
    error: Optional[str] = None


# Style presets for Christian image generation
IMAGE_STYLE_PRESETS: dict[str, str] = {
    "classical_painting": (
        "in the style of a classical Renaissance oil painting, "
        "rich warm colors, dramatic lighting, detailed brushwork, "
        "reminiscent of Raphael or Caravaggio"
    ),
    "watercolor": (
        "in a beautiful watercolor illustration style, "
        "soft flowing colors, gentle light, ethereal atmosphere, "
        "delicate and reverent"
    ),
    "stained_glass": (
        "in the style of a medieval stained glass window, "
        "vibrant jewel-tone colors, bold black outlines, "
        "radiant light effects, Gothic cathedral aesthetic"
    ),
    "modern_illustration": (
        "as a modern digital illustration, clean lines, "
        "warm inviting colors, contemporary art style, "
        "respectful and uplifting"
    ),
    "icon": (
        "in the style of a Byzantine/Orthodox icon, "
        "gold leaf background, flat perspective, "
        "rich jewel colors, halo details, solemn and sacred"
    ),
}


def build_image_prompt(
    user_prompt: str,
    style: str = "classical_painting",
) -> str:
    """
    Enhance a user's image prompt with style and safety guardrails.
    
    Args:
        user_prompt: The user's description of what to generate
        style: One of the IMAGE_STYLE_PRESETS keys
    
    Returns:
        Enhanced prompt string for DALL-E 3
    """
    style_desc = IMAGE_STYLE_PRESETS.get(style, IMAGE_STYLE_PRESETS["classical_painting"])
    
    # Build enhanced prompt with respectful framing
    enhanced = (
        f"Create a beautiful, reverent Christian artwork: {user_prompt}. "
        f"{style_desc}. "
        f"The image should be respectful, dignified, and appropriate for a church setting. "
        f"No text or words in the image."
    )
    
    return enhanced


async def generate_image(
    prompt: str,
    style: str = "classical_painting",
    size: str = "1024x1024",
    quality: str = "standard",
) -> ImageResult:
    """
    Generate a Christian-themed image using OpenAI's DALL-E 3 API.
    
    Flow:
    1. Moderate the prompt for safety
    2. Enhance with style preset
    3. Call DALL-E 3 API
    4. Return image URL
    
    Args:
        prompt: User's description of the desired image
        style: Style preset key (classical_painting, watercolor, etc.)
        size: Image size (1024x1024, 1792x1024, 1024x1792)
        quality: Image quality (standard or hd)
    
    Returns:
        ImageResult with URL or error details
    """
    # Step 1: Safety check
    moderation_result = moderate_image_prompt(prompt)
    if not moderation_result.is_safe:
        return ImageResult(
            success=False,
            error=REFUSAL_MESSAGE,
        )
    
    # Step 2: Build enhanced prompt
    enhanced_prompt = build_image_prompt(prompt, style)
    
    # Step 3: Call OpenAI Images API
    try:
        client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        
        response = await client.images.generate(
            model="dall-e-3",
            prompt=enhanced_prompt,
            size=size,
            quality=quality,
            n=1,
        )
        
        image_data = response.data[0]
        
        return ImageResult(
            success=True,
            image_url=image_data.url,
            revised_prompt=image_data.revised_prompt,
        )
        
    except Exception as e:
        err_str = str(e).lower()
        is_quota_or_key = "quota" in err_str or "api_key" in err_str or "401" in err_str or "429" in err_str or "incorrect api key" in err_str
        
        if is_quota_or_key:
            return ImageResult(
                success=False,
                error=(
                    "[Offline Mode] Image generation requires a valid OpenAI API key with available credits. "
                    "The safety moderation check passed successfully for your prompt. "
                    "To generate images, please add credits to your OpenAI account or configure a valid API key in backend/.env."
                ),
            )
        
        return ImageResult(
            success=False,
            error=f"Image generation failed: {str(e)}",
        )
