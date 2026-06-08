from fastapi import APIRouter

from app.utils.response import success_response

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def health_check() -> dict[str, object]:
    return success_response("UniNeeds API is running")
