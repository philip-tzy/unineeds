from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.routers import (
    auth,
    cart,
    health,
    notifications,
    orders,
    products,
    seller_orders,
    seller_products,
)
from app.utils.response import error_json_response


HTTP_ERROR_MESSAGES = {
    status.HTTP_400_BAD_REQUEST: ("Bad request", "BAD_REQUEST"),
    status.HTTP_401_UNAUTHORIZED: ("Authentication required", "UNAUTHORIZED"),
    status.HTTP_403_FORBIDDEN: ("Access forbidden", "FORBIDDEN"),
    status.HTTP_404_NOT_FOUND: ("Resource not found", "NOT_FOUND"),
}


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        request: Request,
        exc: StarletteHTTPException,
    ) -> JSONResponse:
        default_message, default_error_code = HTTP_ERROR_MESSAGES.get(
            exc.status_code,
            ("Request failed", "HTTP_ERROR"),
        )

        if isinstance(exc.detail, dict):
            message = exc.detail.get("message", default_message)
            error_code = exc.detail.get("error_code", default_error_code)
            details = exc.detail.get("details")
        elif isinstance(exc.detail, str) and exc.detail:
            message = exc.detail
            error_code = default_error_code
            details = None
        else:
            message = default_message
            error_code = default_error_code
            details = None

        return error_json_response(
            status_code=exc.status_code,
            message=message,
            error_code=error_code,
            details=details,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        return error_json_response(
            status_code=422,
            message="Validation error",
            error_code="VALIDATION_ERROR",
            details=exc.errors(),
        )

    @app.exception_handler(Exception)
    async def internal_server_error_handler(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        return error_json_response(
            status_code=500,
            message="Internal server error",
            error_code="INTERNAL_SERVER_ERROR",
            details=None,
        )


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        debug=settings.APP_DEBUG,
        version="0.1.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=upload_path), name="uploads")

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(products.router)
    app.include_router(seller_products.router)
    app.include_router(seller_orders.router)
    app.include_router(cart.router)
    app.include_router(orders.router)
    app.include_router(notifications.router)
    register_exception_handlers(app)

    return app


app = create_app()
