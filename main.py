from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3

# Inicialização da API FastAPI
app = FastAPI(title="Sistema de Agendamento API")

# CONFIGURAÇÃO DE CORS: Permite que o Frontend (HTML/JS) acesse o Backend mesmo estando em locais diferentes
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permite requisições de qualquer origem
    allow_credentials=True,
    allow_methods=["*"],  # Permite todos os métodos HTTP (GET, POST, DELETE, etc.)
    allow_headers=["*"],  # Permite todos os cabeçalhos nas requisições
)

# Nome do arquivo do banco de dados local SQLite
DB_NAME = "agendamentos.db"

# FUNÇÃO DE INICIALIZAÇÃO DO BANCO DE DADOS
def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    # Cria a tabela de agendamentos caso ela ainda não exista no arquivo .db
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS agendamentos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            servico TEXT NOT NULL,
            profissional TEXT NOT NULL,
            nome_cliente TEXT NOT NULL,
            telefone_cliente TEXT NOT NULL,
            data TEXT NOT NULL,
            horario TEXT NOT NULL,
            data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

# Executa a criação do banco de dados ao iniciar o servidor
init_db()

# SCHEMA DE VALIDAÇÃO (Pydantic): Define a estrutura exata que o JSON do Frontend deve ter
class AgendamentoSchema(BaseModel):
    servico: str
    profissional: str
    nome_cliente: str
    telefone_cliente: str
    data: str
    horario: str

# 1. ROTA PARA CRIAR AGENDAMENTO (POST)
@app.post("/api/agendamentos")
def criar_agendamento(dados: AgendamentoSchema):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    # REGRA DE NEGÓCIO: Verifica se o mesmo profissional já tem um cliente agendado no mesmo dia e horário
    cursor.execute(
        "SELECT id FROM agendamentos WHERE profissional = ? AND data = ? AND horario = ?",
        (dados.profissional, dados.data, dados.horario)
    )
    horario_ocupado = cursor.fetchone()
    
    # Se o horário já estiver ocupado, retorna um erro 400 (Bad Request) e para a execução
    if horario_ocupado:
        conn.close()
        raise HTTPException(status_code=400, detail="Desculpe, este horário já foi preenchido.")
    
    # Caso esteja livre, insere o novo agendamento no banco de dados
    cursor.execute(
        """INSERT INTO agendamentos 
           (servico, profissional, nome_cliente, telefone_cliente, data, horario) 
           VALUES (?, ?, ?, ?, ?, ?)""",
        (dados.servico, dados.profissional, dados.nome_cliente, dados.telefone_cliente, dados.data, dados.horario)
    )
    conn.commit()
    conn.close()
    
    return {"status": "sucesso", "mensagem": f"Agendamento de {dados.nome_cliente} confirmado com sucesso!"}

# 2. ROTA PARA LISTAR AGENDAMENTOS
@app.get("/api/agendamentos")
def listar_agendamentos():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    # Busca todos os dados ordenando cronologicamente por data e depois por horário
    cursor.execute("SELECT id, servico, profissional, nome_cliente, telefone_cliente, data, horario FROM agendamentos ORDER BY data, horario")
    linhas = cursor.fetchall()
    conn.close()
    
    # Formata as linhas brutas vindas do banco de dados em uma lista de dicionários/JSON
    lista_agendamentos = []
    for linha in linhas:
        lista_agendamentos.append({
            "id": linha[0],
            "servico": linha[1],
            "profissional": linha[2],
            "nome_cliente": linha[3],
            "telefone_cliente": linha[4],
            "data": linha[5],
            "horario": linha[6]
        })
        
    return lista_agendamentos

# =======================================================
# 3. ROTA PARA CANCELAR/DELETAR UM AGENDAMENTO (DELETE)
# =======================================================
@app.delete("/api/agendamentos/{agendamento_id}")
def cancelar_agendamento(agendamento_id: int):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    # Verifica se o ID enviado pelo Frontend realmente existe no banco de dados
    cursor.execute("SELECT id FROM agendamentos WHERE id = ?", (agendamento_id,))
    existe = cursor.fetchone()
    
    # Se o agendamento não for encontrado, retorna erro 404 (Not Found)
    if not existe:
        conn.close()
        raise HTTPException(status_code=404, detail="Agendamento não encontrado.")
    
    # Caso exista, remove permanentemente o registro da tabela
    cursor.execute("DELETE FROM agendamentos WHERE id = ?", (agendamento_id,))
    conn.commit()
    conn.close()
    
    return {"status": "sucesso", "mensagem": "Agendamento cancelado com sucesso!"}