from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse


def success_response(message: str, data: object | None = None) -> dict[str, object]:
    return {
        "success": True,
        "message": message,
        "data": data if data is not None else {},
    }


def error_response(
    message: str,
    error_code: str,
    details: object | None = None,
) -> dict[str, object]:
    return {
        "success": False,
        "message": message,
        "error_code": error_code,
        "details": details,
    }


def error_json_response(
    status_code: int,
    message: str,
    error_code: str,
    details: object | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=jsonable_encoder(
            error_response(
                message=message,
                error_code=error_code,
                details=details,
            )
        ),
        headers=headers,
    )
