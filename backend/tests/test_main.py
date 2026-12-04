from fastapi import status
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root():
    response = client.get("/")

    assert response.status_code == status.HTTP_200_OK


def test_cors_permite_origem_do_frontend(client):
    origin = "http://localhost:5173"
    response = client.options(
        "/items/",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_cors_bloqueia_origem_desconhecida(client):
    response = client.get("/items/", headers={"Origin": "http://exemplo.com"})

    assert "access-control-allow-origin" not in response.headers
