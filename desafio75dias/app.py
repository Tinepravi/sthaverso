from datetime import datetime, timedelta
import os
import sqlite3
import uuid
from flask import Flask, jsonify, redirect, render_template_string, request, send_from_directory, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.secret_key = "chave_super_secreta_desafio_75_dias"

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DB_PATH = os.path.join(BASE_DIR, "desafio75.db")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

VALOR_COTA_BOLAO = 50.00
DATA_INICIO_PADRAO = "2027-01-04"

METAS = [
    ("🥗 Dieta", "Sem dias off, sem álcool e sem trapacear"),
    ("🏃 Exercício", "45 min de exercícios físicos (parte ao ar livre)"),
    ("💧 Água", "Beber pelo menos 1,5L de água"),
    ("📖 Leitura", "Ler 10 páginas de um livro"),
    ("📸 Foto", "Tirar uma foto sua para acompanhar o progresso"),
]


# --- BANCO DE DADOS ---
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS config (
            chave TEXT PRIMARY KEY,
            valor TEXT
        )
    """)
    cur.execute(
        "INSERT OR IGNORE INTO config (chave, valor) VALUES ('data_inicio', ?)",
        (DATA_INICIO_PADRAO,),
    )

    cur.execute("""
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            usuario TEXT UNIQUE NOT NULL,
            senha_hash TEXT NOT NULL,
            avatar TEXT DEFAULT '',
            pago INTEGER DEFAULT 0,
            is_admin INTEGER DEFAULT 0
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS progresso (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            dia INTEGER NOT NULL,
            c0 INTEGER DEFAULT 0,
            c1 INTEGER DEFAULT 0,
            c2 INTEGER DEFAULT 0,
            c3 INTEGER DEFAULT 0,
            c4 INTEGER DEFAULT 0,
            peso TEXT DEFAULT '',
            livro TEXT DEFAULT '',
            nota TEXT DEFAULT '',
            foto_dia TEXT DEFAULT '',
            UNIQUE(user_id, dia)
        )
    """)
    conn.commit()
    conn.close()


init_db()


def garantir_dias_usuario(user_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT COUNT(*) as total FROM progresso WHERE user_id = ?", (user_id,)
    )
    if cur.fetchone()["total"] == 0:
        registros = [(user_id, d) for d in range(1, 76)]
        cur.executemany(
            "INSERT INTO progresso (user_id, dia) VALUES (?, ?)", registros
        )
        conn.commit()
    conn.close()


def salvar_imagem(arquivo):
    if not arquivo or arquivo.filename == "":
        return ""
    ext = os.path.splitext(secure_filename(arquivo.filename))[1].lower()
    if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
        return ""
    nome_unico = f"{uuid.uuid4().hex}{ext}"
    arquivo.save(os.path.join(UPLOAD_FOLDER, nome_unico))
    return nome_unico


# --- ROTAS DE ARQUIVOS E AUTENTICAÇÃO ---
@app.route("/uploads/<filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route("/", methods=["GET"])
def index():
    if "user_id" in session:
        return redirect(url_for("dashboard"))
    return render_template_string(HTML_LOGIN, erro=request.args.get("erro", ""))


@app.route("/login", methods=["POST"])
def login():
    usuario = request.form.get("usuario", "").strip().lower()
    senha = request.form.get("senha", "")

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM usuarios WHERE usuario = ?", (usuario,)
    ).fetchone()
    conn.close()

    if user and check_password_hash(user["senha_hash"], senha):
        session["user_id"] = user["id"]
        garantir_dias_usuario(user["id"])
        return redirect(url_for("dashboard"))

    return redirect(url_for("index", erro="Usuário ou senha inválidos!"))


@app.route("/registrar", methods=["POST"])
def registrar():
    nome = request.form.get("nome", "").strip()
    usuario = request.form.get("usuario", "").strip().lower()
    senha = request.form.get("senha", "")
    avatar = salvar_imagem(request.files.get("avatar"))

    if not nome or not usuario or not senha:
        return redirect(url_for("index", erro="Preencha todos os campos!"))

    conn = get_db()
    cur = conn.cursor()
    # O primeiro usuário cadastrado vira Admin automaticamente
    total_users = cur.execute("SELECT COUNT(*) as c FROM usuarios").fetchone()[
        "c"
    ]
    is_admin = 1 if total_users == 0 else 0

    try:
        cur.execute(
            "INSERT INTO usuarios (nome, usuario, senha_hash, avatar, is_admin) VALUES (?, ?, ?, ?, ?)",
            (nome, usuario, generate_password_hash(senha), avatar, is_admin),
        )
        conn.commit()
        user_id = cur.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        return redirect(url_for("index", erro="Este nome de usuário já existe!"))

    conn.close()
    session["user_id"] = user_id
    garantir_dias_usuario(user_id)
    return redirect(url_for("dashboard"))


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("index"))


# --- PAINEL PRINCIPAL ---
@app.route("/dashboard")
def dashboard():
    if "user_id" not in session:
        return redirect(url_for("index"))

    conn = get_db()
    me = conn.execute(
        "SELECT * FROM usuarios WHERE id = ?", (session["user_id"],)
    ).fetchone()
    if not me:
        session.clear()
        return redirect(url_for("index"))

    data_inicio_str = conn.execute(
        "SELECT valor FROM config WHERE chave = 'data_inicio'"
    ).fetchone()["valor"]
    dt_inicio = datetime.strptime(data_inicio_str, "%Y-%m-%d")
    dt_fim = dt_inicio + timedelta(days=74)

    # Buscar todos os participantes e calcular ranking
    usuarios = conn.execute("SELECT * FROM usuarios").fetchall()
    ranking = []
    total_pagos = 0

    for u in usuarios:
        if u["pago"] == 1:
            total_pagos += 1

        dias_rows = conn.execute(
            "SELECT * FROM progresso WHERE user_id = ? ORDER BY dia ASC",
            (u["id"],),
        ).fetchall()
        dias_completos = 0
        total_checks = 0
        ultima_foto = u["avatar"]

        for r in dias_rows:
            soma_dia = r["c0"] + r["c1"] + r["c2"] + r["c3"] + r["c4"]
            total_checks += soma_dia
            if soma_dia == 5:
                dias_completos += 1
            if r["foto_dia"]:
                ultima_foto = r["foto_dia"]

        ranking.append({
            "id": u["id"],
            "nome": u["nome"],
            "usuario": u["usuario"],
            "avatar": u["avatar"],
            "ultima_foto": ultima_foto,
            "pago": u["pago"],
            "dias_completos": dias_completos,
            "total_checks": total_checks,
            "percentual": round((dias_completos / 75) * 100, 1),
        })

    # Ordena: quem tem mais dias 100% completos, desempate por total de tarefas feitas
    ranking.sort(
        key=lambda x: (x["dias_completos"], x["total_checks"]), reverse=True
    )

    montante_atual = total_pagos * VALOR_COTA_BOLAO
    montante_potencial = len(usuarios) * VALOR_COTA_BOLAO

    conn.close()

    return render_template_string(
        HTML_DASHBOARD,
        me=me,
        ranking=ranking,
        data_inicio=data_inicio_str,
        data_inicio_br=dt_inicio.strftime("%d/%m/%Y"),
        data_fim_br=dt_fim.strftime("%d/%m/%Y"),
        montante_atual=f"{montante_atual:,.2f}".replace(",", "X")
        .replace(".", ",")
        .replace("X", "."),
        montante_potencial=f"{montante_potencial:,.2f}".replace(",", "X")
        .replace(".", ",")
        .replace("X", "."),
        total_pagos=total_pagos,
        total_participantes=len(usuarios),
        metas=METAS,
    )


# --- APIs INTERATIVAS ---
@app.route("/api/progresso/<int:user_id>")
def api_progresso(user_id):
    if "user_id" not in session:
        return jsonify({"erro": "Não autorizado"}), 401

    conn = get_db()
    user = conn.execute(
        "SELECT id, nome, usuario, avatar, pago FROM usuarios WHERE id = ?",
        (user_id,),
    ).fetchone()
    rows = conn.execute(
        "SELECT * FROM progresso WHERE user_id = ? ORDER BY dia ASC", (user_id,)
    ).fetchall()
    data_inicio_str = conn.execute(
        "SELECT valor FROM config WHERE chave = 'data_inicio'"
    ).fetchone()["valor"]
    conn.close()

    dt_inicio = datetime.strptime(data_inicio_str, "%Y-%m-%d")
    dias_sem = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]

    dias_lista = []
    for r in rows:
        dt_d = dt_inicio + timedelta(days=r["dia"] - 1)
        dias_lista.append({
            "dia": r["dia"],
            "data_br": f"{dt_d.strftime('%d/%m/%Y')} ({dias_sem[dt_d.weekday()]})",
            "checks": [r["c0"], r["c1"], r["c2"], r["c3"], r["c4"]],
            "peso": r["peso"],
            "livro": r["livro"],
            "nota": r["nota"],
            "foto_dia": r["foto_dia"],
        })

    return jsonify({
        "user": dict(user),
        "pode_editar": (session["user_id"] == user_id),
        "dias": dias_lista,
    })


@app.route("/api/salvar_dia", methods=["POST"])
def api_salvar_dia():
    if "user_id" not in session:
        return jsonify({"erro": "Não autorizado"}), 401

    user_id = session["user_id"]
    dia = int(request.form.get("dia"))
    c0 = int(request.form.get("c0", 0))
    c1 = int(request.form.get("c1", 0))
    c2 = int(request.form.get("c2", 0))
    c3 = int(request.form.get("c3", 0))
    c4 = int(request.form.get("c4", 0))
    peso = request.form.get("peso", "").strip()
    livro = request.form.get("livro", "").strip()
    nota = request.form.get("nota", "").strip()

    nova_foto = salvar_imagem(request.files.get("foto_dia"))

    conn = get_db()
    if nova_foto:
        conn.execute(
            """
            UPDATE progresso 
            SET c0=?, c1=?, c2=?, c3=?, c4=?, peso=?, livro=?, nota=?, foto_dia=?
            WHERE user_id=? AND dia=?
        """,
            (c0, c1, c2, c3, c4, peso, livro, nota, nova_foto, user_id, dia),
        )
    else:
        conn.execute(
            """
            UPDATE progresso 
            SET c0=?, c1=?, c2=?, c3=?, c4=?, peso=?, livro=?, nota=?
            WHERE user_id=? AND dia=?
        """,
            (c0, c1, c2, c3, c4, peso, livro, nota, user_id, dia),
        )
    conn.commit()
    conn.close()

    return jsonify({"ok": True, "foto_dia": nova_foto})


@app.route("/api/toggle_pagamento/<int:target_id>", methods=["POST"])
def toggle_pagamento(target_id):
    if "user_id" not in session:
        return redirect(url_for("index"))

    conn = get_db()
    me = conn.execute(
        "SELECT is_admin FROM usuarios WHERE id = ?", (session["user_id"],)
    ).fetchone()
    if me and me["is_admin"] == 1:
        atual = conn.execute(
            "SELECT pago FROM usuarios WHERE id = ?", (target_id,)
        ).fetchone()["pago"]
        novo = 0 if atual == 1 else 1
        conn.execute(
            "UPDATE usuarios SET pago = ? WHERE id = ?", (novo, target_id)
        )
        conn.commit()
    conn.close()
    return redirect(url_for("dashboard"))


@app.route("/api/atualizar_data", methods=["POST"])
def atualizar_data():
    if "user_id" not in session:
        return redirect(url_for("index"))

    nova_data = request.form.get("data_inicio", "")
    conn = get_db()
    me = conn.execute(
        "SELECT is_admin FROM usuarios WHERE id = ?", (session["user_id"],)
    ).fetchone()
    if me and me["is_admin"] == 1 and nova_data:
        conn.execute(
            "UPDATE config SET valor = ? WHERE chave = 'data_inicio'",
            (nova_data,),
        )
        conn.commit()
    conn.close()
    return redirect(url_for("dashboard"))


# --- TEMPLATES HTML / CSS / JS ---
HTML_LOGIN = """
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Desafio 75 Dias - Login</title>
<style>
    body { font-family: 'Segoe UI', sans-serif; background: #FFF9E6; margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; color: #2F3542; }
    .container { background: #FFF; padding: 30px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); width: 90%; max-width: 420px; border-top: 8px solid #FF6B6B; }
    h1 { text-align: center; color: #FF6B6B; margin-top: 0; }
    .tabs { display: flex; margin-bottom: 20px; border-bottom: 2px solid #F1F2F6; }
    .tab { flex: 1; text-align: center; padding: 10px; cursor: pointer; font-weight: bold; color: #747D8C; }
    .tab.active { color: #FF6B6B; border-bottom: 3px solid #FF6B6B; }
    input { width: 100%; padding: 12px; margin: 8px 0 15px; border: 1px solid #DFE4EA; border-radius: 8px; box-sizing: border-box; font-size: 14px; }
    button { width: 100%; padding: 12px; background: #2ECC71; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; }
    button:hover { background: #27AE60; }
    .erro { background: #FF4757; color: white; padding: 10px; border-radius: 8px; text-align: center; margin-bottom: 15px; font-weight: bold; }
    .hidden { display: none; }
</style>
</head>
<body>
<div class="container">
    <h1>🌟 Desafio 75 Dias</h1>
    <p style="text-align:center; color:#57606F;">Bolão R$ 50,00 • Disciplina é Liberdade</p>
    {% if erro %}<div class="erro">{{ erro }}</div>{% endif %}
    
    <div class="tabs">
        <div class="tab active" onclick="mostrar('login')">Entrar</div>
        <div class="tab" onclick="mostrar('cadastro')">Criar Conta</div>
    </div>

    <form id="form-login" action="/login" method="POST">
        <label>Usuário</label>
        <input type="text" name="usuario" placeholder="Seu login" required>
        <label>Senha</label>
        <input type="password" name="senha" placeholder="Sua senha" required>
        <button type="submit">Entrar no Desafio 🚀</button>
    </form>

    <form id="form-cadastro" class="hidden" action="/registrar" method="POST" enctype="multipart/form-data">
        <label>Seu Nome</label>
        <input type="text" name="nome" placeholder="Ex: Ana Silva" required>
        <label>Usuário (para login)</label>
        <input type="text" name="usuario" placeholder="Ex: anasilva" required>
        <label>Senha</label>
        <input type="password" name="senha" placeholder="Crie uma senha" required>
        <label>Foto de Perfil (Opcional)</label>
        <input type="file" name="avatar" accept="image/*">
        <button type="submit" style="background:#4ECDC4;">Participar do Bolão ✨</button>
    </form>
</div>
<script>
function mostrar(aba) {
    document.getElementById('form-login').classList.toggle('hidden', aba !== 'login');
    document.getElementById('form-cadastro').classList.toggle('hidden', aba !== 'cadastro');
    document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', (aba === 'login' && i === 0) || (aba === 'cadastro' && i === 1)));
}
</script>
</body>
</html>
"""

HTML_DASHBOARD = """
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Desafio 75 Dias - Ranking & Bolão</title>
<style>
    :root {
        --fundo: #FFF9E6;
        --topo: #FF6B6B;
        --verde: #2ECC71;
        --vermelho: #FF4757;
        --amarelo: #FFE66D;
        --azul: #4ECDC4;
        --texto: #2F3542;
    }
    body { font-family: 'Segoe UI', sans-serif; background: var(--fundo); margin: 0; color: var(--texto); }
    header { background: var(--topo); color: white; padding: 15px 25px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    header h1 { margin: 0; font-size: 22px; }
    .btn-sair { background: rgba(0,0,0,0.2); color: white; text-decoration: none; padding: 8px 14px; border-radius: 8px; font-weight: bold; }
    
    /* Barra do Bolão e Datas */
    .painel-topo { max-width: 1100px; margin: 20px auto; padding: 0 15px; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 15px; }
    .card-info { background: white; padding: 18px; border-radius: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); border-left: 6px solid var(--azul); }
    .card-bolao { border-left-color: var(--verde); background: linear-gradient(135deg, #ffffff 0%, #eafff2 100%); }
    .valor-bolao { font-size: 28px; font-weight: 900; color: #27AE60; margin: 5px 0; }
    
    /* Lista / Ranking de Integrantes (Foto + Ficha ao lado) */
    .container { max-width: 1100px; margin: 10px auto 40px; padding: 0 15px; }
    .ficha-integrante { background: white; border-radius: 16px; padding: 16px; margin-bottom: 16px; display: flex; align-items: center; gap: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); cursor: pointer; transition: transform 0.15s; border: 2px solid transparent; }
    .ficha-integrante:hover { transform: translateY(-2px); border-color: var(--azul); }
    .posicao { font-size: 24px; font-weight: 900; width: 45px; text-align: center; color: var(--topo); }
    .foto-box { position: relative; width: 85px; height: 85px; flex-shrink: 0; }
    .foto-box img { width: 85px; height: 85px; border-radius: 14px; object-fit: cover; border: 3px solid var(--amarelo); background: #EEE; }
    .dados-ficha { flex: 1; }
    .dados-ficha h3 { margin: 0 0 6px; font-size: 19px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .badge-pago { font-size: 12px; padding: 3px 9px; border-radius: 20px; color: white; font-weight: bold; }
    .pago-sim { background: var(--verde); }
    .pago-nao { background: var(--vermelho); }
    .barra-bg { background: #F1F2F6; height: 14px; border-radius: 10px; overflow: hidden; margin: 8px 0; }
    .barra-fill { background: var(--verde); height: 100%; transition: width 0.3s; }

    /* Modal do Calendário de 75 Dias */
    .modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.65); z-index: 1000; overflow-y: auto; padding: 20px; }
    .modal-content { background: var(--fundo); max-width: 960px; margin: 20px auto; border-radius: 18px; padding: 25px; position: relative; box-shadow: 0 15px 40px rgba(0,0,0,0.3); }
    .fechar-modal { position: absolute; right: 20px; top: 15px; font-size: 26px; font-weight: bold; cursor: pointer; color: var(--vermelho); }
    .grid-layout { display: grid; grid-template-columns: 300px 1fr; gap: 20px; margin-top: 15px; }
    @media (max-width: 780px) { .grid-layout { grid-template-columns: 1fr; } }

    .mapa-75 { background: white; padding: 15px; border-radius: 12px; display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; align-content: start; }
    .btn-dia { padding: 8px 0; border: none; border-radius: 6px; font-weight: bold; color: white; cursor: pointer; font-size: 12px; }
    .dia-verde { background: var(--verde); }
    .dia-vermelho { background: var(--vermelho); }
    .dia-selecionado { outline: 3px solid #2F3542; background: var(--amarelo) !important; color: #2F3542 !important; }

    .painel-dia { background: white; padding: 20px; border-radius: 12px; }
    .btn-check { width: 100%; text-align: left; padding: 12px 15px; margin-bottom: 8px; border: none; border-radius: 10px; color: white; font-weight: bold; font-size: 14px; cursor: pointer; }
    .check-ok { background: var(--verde); }
    .check-no { background: var(--vermelho); }
    .input-dia { width: 100%; padding: 9px; margin: 5px 0 12px; border: 1px solid #DDD; border-radius: 8px; box-sizing: border-box; }
    .btn-salvar { background: var(--azul); color: white; border: none; padding: 12px 20px; border-radius: 10px; font-weight: bold; font-size: 15px; cursor: pointer; width: 100%; }
    .foto-preview { max-width: 100%; max-height: 220px; border-radius: 10px; margin-top: 10px; border: 2px solid #EEE; }
</style>
</head>
<body>

<header>
    <h1>🌟 Desafio 75 Dias — Olá, {{ me['nome'] }}!</h1>
    <div>
        <button onclick="abrirFicha({{ me['id'] }})" style="background:var(--amarelo); color:#2F3542; border:none; padding:8px 14px; border-radius:8px; font-weight:bold; cursor:pointer; margin-right:8px;">📋 Minha Ficha</button>
        <a href="/logout" class="btn-sair">Sair</a>
    </div>
</header>

<div class="painel-topo">
    <!-- Contador do Bolão -->
    <div class="card-info card-bolao">
        <div style="font-weight:bold; color:#57606F;">💰 MONTANTE DO BOLÃO (R$ 50,00 / pessoa)</div>
        <div class="valor-bolao">R$ {{ montante_atual }}</div>
        <div style="font-size:13px; color:#57606F;">
            ✅ {{ total_pagos }} de {{ total_participantes }} pagantes confirmados<br>
            🎯 Potencial total se todos pagarem: <strong>R$ {{ montante_potencial }}</strong>
        </div>
    </div>

    <!-- Cronograma -->
    <div class="card-info">
        <div style="font-weight:bold; color:#57606F;">📅 CRONOGRAMA DO DESAFIO</div>
        <div style="margin: 8px 0; font-size: 15px;">
            🚀 <strong>Início:</strong> {{ data_inicio_br }}<br>
            🏁 <strong>Término (75º dia):</strong> {{ data_fim_br }}
        </div>
        {% if me['is_admin'] == 1 %}
        <form action="/api/atualizar_data" method="POST" style="display:flex; gap:6px; margin-top:8px;">
            <input type="date" name="data_inicio" value="{{ data_inicio }}" style="padding:5px; border-radius:6px; border:1px solid #CCC;">
            <button type="submit" style="background:var(--topo); color:white; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:bold;">Alterar Início</button>
        </form>
        {% endif %}
    </div>
</div>

<div class="container">
    <h2>🏆 Ranking & Fichas das Integrantes (Clique para abrir o progresso)</h2>

    {% for p in ranking %}
    <div class="ficha-integrante" onclick="abrirFicha({{ p['id'] }})">
        <div class="posicao">
            {% if loop.index == 1 %}🥇{% elif loop.index == 2 %}🥈{% elif loop.index == 3 %}🥉{% else %}#{{ loop.index }}{% endif %}
        </div>
        
        <div class="foto-box">
            {% if p['ultima_foto'] %}
                <img src="/uploads/{{ p['ultima_foto'] }}" alt="Foto">
            {% else %}
                <img src="https://ui-avatars.com{{ p['nome'] }}&background=FF6B6B&color=fff&size=128" alt="Avatar">
            {% endif %}
        </div>

        <div class="dados-ficha">
            <h3>
                {{ p['nome'] }}
                {% if p['pago'] == 1 %}
                    <span class="badge-pago pago-sim">💲 R$ 50 Pago</span>
                {% else %}
                    <span class="badge-pago pago-nao">⏳ Pagamento Pendente</span>
                {% endif %}

                {% if me['is_admin'] == 1 %}
                <form action="/api/toggle_pagamento/{{ p['id'] }}" method="POST" style="display:inline;" onclick="event.stopPropagation();">
                    <button type="submit" style="font-size:11px; padding:3px 8px; border-radius:6px; border:1px solid #CCC; cursor:pointer;">
                        {% if p['pago'] == 1 %}Desmarcar Pago{% else %}Confirmar R$ 50{% endif %}
                    </button>
                </form>
                {% endif %}
            </h3>

            <div style="font-size:14px; color:#57606F;">
                <strong>{{ p['dias_completos'] }}/75 dias completos</strong> ({{ p['percentual'] }}%) • {{ p['total_checks'] }} metas concluídas no total
            </div>

            <div class="barra-bg">
                <div class="barra-fill" style="width: {{ p['percentual'] }}%;"></div>
            </div>
        </div>
    </div>
    {% endfor %}
</div>

<!-- MODAL DE PROGRESSO INDIVIDUAL (75 DIAS) -->
<div id="modalFicha" class="modal">
    <div class="modal-content">
        <span class="fechar-modal" onclick="fecharModal()">&times;</span>
        <h2 id="modalNome" style="margin:0; color:var(--topo);">Ficha de Progresso</h2>
        <p id="modalSubtitulo" style="margin:4px 0 10px; color:#57606F;"></p>

        <div class="grid-layout">
            <div>
                <div style="font-weight:bold; margin-bottom:8px;">📅 Mapa dos 75 Dias (Verde = 100% | Vermelho = Falta):</div>
                <div id="mapa75" class="mapa-75"></div>
            </div>

            <div class="painel-dia">
                <h3 id="tituloDia" style="margin-top:0; color:#0984E3;">Dia 1</h3>
                <div id="listaChecks"></div>

                <hr style="border:none; border-top:1px solid #EEE; margin:15px 0;">

                <label><strong>⚖️ Peso / Medida:</strong></label>
                <input type="text" id="inputPeso" class="input-dia" placeholder="Ex: 68,5 kg">

                <label><strong>📚 Livro / Páginas lidas:</strong></label>
                <input type="text" id="inputLivro" class="input-dia" placeholder="Ex: Hábitos Atômicos - pág. 10 a 20">

                <label><strong>💬 Como foi o dia:</strong></label>
                <input type="text" id="inputNota" class="input-dia" placeholder="Resumo do dia...">

                <div id="areaUpload">
                    <label><strong>📸 Foto do Dia (Progresso):</strong></label>
                    <input type="file" id="inputFoto" accept="image/*" class="input-dia">
                </div>

                <div id="boxFotoAtual"></div>

                <button id="btnSalvarDia" class="btn-salvar" onclick="salvarDia()">💾 Salvar Progresso do Dia</button>
            </div>
        </div>
    </div>
</div>

<script>
const METAS_TEXTO = [
    "🥗 Dieta — Sem dias off, sem álcool e sem trapacear",
    "🏃 Exercício — 45 min de exercícios físicos (parte ao ar livre)",
    "💧 Água — Beber pelo menos 1,5L de água",
    "📖 Leitura — Ler 10 páginas de um livro",
    "📸 Foto — Tirar uma foto sua para acompanhar o progresso"
];

let dadosUsuarioAtual = null;
let diaSelecionado = 1;

async function abrirFicha(userId) {
    const res = await fetch(`/api/progresso/${userId}`);
    dadosUsuarioAtual = await res.json();

    document.getElementById('modalNome').innerText = `📋 Ficha de ${dadosUsuarioAtual.user.nome}`;
    document.getElementById('modalSubtitulo').innerText = dadosUsuarioAtual.pode_editar 
        ? "Modo Edição: Clique nas metas para deixar VERDE e salve seus dados." 
        : "Modo Visualização: Acompanhando o desempenho do integrante.";

    document.getElementById('btnSalvarDia').style.display = dadosUsuarioAtual.pode_editar ? 'block' : 'none';
    document.getElementById('areaUpload').style.display = dadosUsuarioAtual.pode_editar ? 'block' : 'none';

    // Abre no primeiro dia incompleto
    const prox = dadosUsuarioAtual.dias.find(d => d.checks.reduce((a,b)=>a+b, 0) < 5);
    diaSelecionado = prox ? prox.dia : 1;

    renderizarMapa();
    renderizarDia();
    document.getElementById('modalFicha').style.display = 'block';
}

function fecharModal() {
    document.getElementById('modalFicha').style.display = 'none';
    location.reload(); // Atualiza ranking e fotos na tela principal
}

function renderizarMapa() {
    const mapa = document.getElementById('mapa75');
    mapa.innerHTML = '';
    dadosUsuarioAtual.dias.forEach(d => {
        const completo = d.checks.reduce((a,b)=>a+b, 0) === 5;
        const btn = document.createElement('button');
        btn.innerText = d.dia;
        btn.className = `btn-dia ${completo ? 'dia-verde' : 'dia-vermelho'} ${d.dia === diaSelecionado ? 'dia-selecionado' : ''}`;
        btn.onclick = () => { diaSelecionado = d.dia; renderizarMapa(); renderizarDia(); };
        mapa.appendChild(btn);
    });
}

function renderizarDia() {
    const info = dadosUsuarioAtual.dias[diaSelecionado - 1];
    document.getElementById('tituloDia').innerText = `🔥 DIA ${info.dia} — ${info.data_br}`;

    const lista = document.getElementById('listaChecks');
    lista.innerHTML = '';
    METAS_TEXTO.forEach((texto, idx) => {
        const marcado = info.checks[idx] === 1;
        const btn = document.createElement('button');
        btn.className = `btn-check ${marcado ? 'check-ok' : 'check-no'}`;
        btn.innerText = `${marcado ? '✔' : '✖'}  ${texto}`;
        if (dadosUsuarioAtual.pode_editar) {
            btn.onclick = () => {
                info.checks[idx] = marcado ? 0 : 1;
                renderizarDia();
                renderizarMapa();
            };
        }
        lista.appendChild(btn);
    });

    const p = document.getElementById('inputPeso');
    const l = document.getElementById('inputLivro');
    const n = document.getElementById('inputNota');
    p.value = info.peso || '';
    l.value = info.livro || '';
    n.value = info.nota || '';
    p.disabled = l.disabled = n.disabled = !dadosUsuarioAtual.pode_editar;

    const boxFoto = document.getElementById('boxFotoAtual');
    boxFoto.innerHTML = info.foto_dia 
        ? `<p style="margin:5px 0;"><strong>Foto registrada neste dia:</strong></p><img src="/uploads/${info.foto_dia}" class="foto-preview">` 
        : '';
}

async function salvarDia() {
    const info = dadosUsuarioAtual.dias[diaSelecionado - 1];
    const formData = new FormData();
    formData.append('dia', diaSelecionado);
    info.checks.forEach((val, i) => formData.append(`c${i}`, val));
    formData.append('peso', document.getElementById('inputPeso').value);
    formData.append('livro', document.getElementById('inputLivro').value);
    formData.append('nota', document.getElementById('inputNota').value);

    const fileInput = document.getElementById('inputFoto');
    if (fileInput.files.length > 0) {
        formData.append('foto_dia', fileInput.files[0]);
    }

    const res = await fetch('/api/salvar_dia', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.ok) {
        if (data.foto_dia) info.foto_dia = data.foto_dia;
        info.peso = document.getElementById('inputPeso').value;
        info.livro = document.getElementById('inputLivro').value;
        info.nota = document.getElementById('inputNota').value;
        fileInput.value = '';
        renderizarDia();
        alert(`✅ Progresso do Dia ${diaSelecionado} salvo!`);
    }
}
</script>
</body>
</html>
"""

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
