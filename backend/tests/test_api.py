VALID = ["paint_candy_red", "wheels_polished", "interior_black_vinyl"]


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_get_model_returns_categories_and_rules(client):
    data = client.get("/api/models/bravado-v8").json()
    assert [c["code"] for c in data["model"]["categories"]] == ["paint", "wheels", "interior", "packages"]
    assert {"option": "wheels_gold", "kind": "requires", "target": "pkg_blackout"} in data["rules"]


def test_unknown_model_is_404(client):
    assert client.get("/api/models/nope").status_code == 404


def test_quote_valid(client):
    data = client.post("/api/models/bravado-v8/quote", json={"option_codes": VALID}).json()
    assert data["valid"] is True
    assert data["total"] == 48900 + 1200


def test_quote_with_conflict(client):
    codes = ["paint_candy_red", "wheels_gold", "interior_black_vinyl"]
    data = client.post("/api/models/bravado-v8/quote", json={"option_codes": codes}).json()
    assert data["valid"] is False
    assert "Classic 5-spoke, gold requires Blackout package." in data["conflicts"]


def test_quote_unknown_option_is_400(client):
    r = client.post("/api/models/bravado-v8/quote", json={"option_codes": ["paint_gold"]})
    assert r.status_code == 400


def test_save_and_load_configuration_anonymously(client):
    r = client.post("/api/configurations", json={"model_slug": "bravado-v8", "option_codes": VALID})
    assert r.status_code == 201
    code = r.json()["share_code"]
    loaded = client.get(f"/api/configurations/{code}").json()
    assert loaded["option_codes"] == sorted(VALID)
    assert loaded["total_price"] == 50100


def test_invalid_configuration_cannot_be_saved(client):
    r = client.post("/api/configurations", json={"model_slug": "bravado-v8", "option_codes": ["paint_candy_red"]})
    assert r.status_code == 400


def test_my_configurations_requires_login(client):
    assert client.get("/api/me/configurations").status_code == 401


def test_logged_in_user_sees_own_configurations(client, user_headers):
    client.post("/api/configurations", json={"model_slug": "bravado-v8", "option_codes": VALID}, headers=user_headers)
    client.post("/api/configurations", json={"model_slug": "bravado-v8", "option_codes": VALID})  # anonymous
    mine = client.get("/api/me/configurations", headers=user_headers).json()
    assert len(mine) == 1


def test_wrong_password_is_401(client):
    r = client.post("/api/auth/login", data={"username": "admin@carconfig.dev", "password": "wrong"})
    assert r.status_code == 401


def test_only_admin_can_change_prices(client, user_headers, admin_headers):
    url = "/api/admin/options/paint_candy_red"
    assert client.patch(url, json={"price": 1500}, headers=user_headers).status_code == 403
    r = client.patch(url, json={"price": 1500}, headers=admin_headers)
    assert r.status_code == 200
    assert r.json()["price"] == 1500


def test_live_sync_broadcasts_to_other_clients(client):
    with client.websocket_connect("/ws/sessions/demo") as phone, client.websocket_connect("/ws/sessions/demo") as screen:
        phone.send_json({"type": "selection", "option_codes": VALID})
        assert screen.receive_json() == {"type": "selection", "option_codes": VALID}
