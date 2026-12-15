"""One asyncpg URL/SSL policy shared by runtime and Alembic."""
import ssl
from sqlalchemy.engine import URL, make_url


def database_options(value: str) -> tuple[URL, dict[str, object]]:
    url = make_url(value)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+asyncpg")
    query = dict(url.query)
    mode = query.pop("sslmode", None)
    query.pop("channel_binding", None)
    connect_args = {}
    if mode is not None:
        if mode not in {"require", "verify-ca", "verify-full", "disable"}:
            raise ValueError("Use sslmode=require, verify-ca, verify-full, or disable")
        connect_args["ssl"] = False if mode == "disable" else ssl.create_default_context()
    return url.set(query=query), connect_args
