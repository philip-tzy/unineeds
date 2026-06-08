from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.utils.exceptions import bad_request


ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def validate_image_upload(
    file: UploadFile,
    max_size_bytes: int,
    too_large_message: str,
) -> bytes:
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise bad_request(
            "Only jpg, jpeg, png, and webp files are allowed",
            "INVALID_FILE_TYPE",
        )

    content = file.file.read()
    if len(content) > max_size_bytes:
        raise bad_request(
            too_large_message,
            "FILE_TOO_LARGE",
        )

    return content


def validate_product_image(file: UploadFile, max_size_bytes: int) -> bytes:
    return validate_image_upload(
        file=file,
        max_size_bytes=max_size_bytes,
        too_large_message="Product image size must not exceed 2MB",
    )


def validate_payment_proof_image(file: UploadFile, max_size_bytes: int) -> bytes:
    return validate_image_upload(
        file=file,
        max_size_bytes=max_size_bytes,
        too_large_message="Payment proof size must not exceed 2MB",
    )


def save_upload_file(
    content: bytes,
    upload_dir: Path,
    url_prefix: str,
    original_filename: str | None,
    content_type: str | None,
) -> str:
    upload_dir.mkdir(parents=True, exist_ok=True)

    extension = ALLOWED_IMAGE_TYPES.get(content_type or "")
    if not extension and original_filename:
        extension = Path(original_filename).suffix.lower()

    filename = f"{uuid4().hex}{extension or ''}"
    destination = upload_dir / filename
    destination.write_bytes(content)

    return f"{url_prefix.rstrip('/')}/{filename}"
