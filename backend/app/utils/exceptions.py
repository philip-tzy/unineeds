from fastapi import HTTPException, status

from app.utils.response import error_response


def api_exception(
    status_code: int,
    message: str,
    error_code: str,
    details: object | None = None,
) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail=error_response(
            message=message,
            error_code=error_code,
            details=details,
        ),
    )


def unauthorized(message: str = "Authentication required") -> HTTPException:
    return api_exception(
        status.HTTP_401_UNAUTHORIZED,
        message,
        "UNAUTHORIZED",
    )


def forbidden(message: str, error_code: str = "FORBIDDEN") -> HTTPException:
    return api_exception(
        status.HTTP_403_FORBIDDEN,
        message,
        error_code,
    )


def bad_request(message: str, error_code: str = "BAD_REQUEST") -> HTTPException:
    return api_exception(
        status.HTTP_400_BAD_REQUEST,
        message,
        error_code,
    )


def not_found(message: str, error_code: str = "NOT_FOUND") -> HTTPException:
    return api_exception(
        status.HTTP_404_NOT_FOUND,
        message,
        error_code,
    )
