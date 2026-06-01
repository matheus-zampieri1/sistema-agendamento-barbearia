document.addEventListener('DOMContentLoaded', () => {
    // SELETORES DOS ELEMENTOS DA INTERFACE
    const tabela = document.getElementById('tabela-agendamentos'); // O corpo (tbody) da tabela que receberá os dados
    const API_URL = "http://127.0.0.1:8000/api/agendamentos";      // Endpoint comum para requisições HTTP do sistema

    // DICIONÁRIOS DE MAPEAMENTO: Traduzem as chaves armazenadas no banco de dados para nomes elegantes na tabela
    const nomesServicos = {
        corte: 'Corte de Cabelo',
        barba: 'Barba Completa',
        combo: 'Combo Cabelo + Barba'
    };

    const nomesProfissionais = {
        marcos: 'Marcos Oliveira',
        lucas: 'Lucas Souza'
    };

    // 1. CONSULTA HTTP (GET): REQUISIÇÃO E CONSTRUÇÃO DINÂMICA DA TABELA
    const carregarAgendamentos = async () => {
        try {
            // Realiza a chamada assíncrona para coletar a lista de agendamentos salvos no banco SQLite
            const resposta = await fetch(API_URL);
            const agendamentos = await resposta.json();

            // Validação preventiva: Trata o caso do banco de dados estar sem nenhum registro
            if (agendamentos.length === 0) {
                tabela.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                            <i class="fa-solid fa-calendar-xmark"></i> Nenhum agendamento encontrado no banco de dados.
                        </td>
                    </tr>`;
                return;
            }

            // Limpa mensagens residuais ou de carregamento que estejam dentro do tbody
            tabela.innerHTML = '';

            // Laço de repetição (Loop) para ler objeto por objeto e renderizar as linhas HTML
            agendamentos.forEach(item => {
                // Formatação visual: Converte a data de AAAA-MM-DD para o padrão brasileiro DD/MM/AAAA
                const dataFormatada = item.data.split('-').reverse().join('/');
                
                // Aplica a tradução amigável dos dicionários. Caso a chave não exista, exibe o termo original.
                const servicoNome = nomesServicos[item.servico] || item.servico;
                const profissionalNome = nomesProfissionais[item.profissional] || item.profissional;

                // Cria o elemento estrutural de linha (tr) e injeta o conteúdo com os dados do cliente
                const linha = document.createElement('tr');
                linha.innerHTML = `
                    <td><strong>${item.nome_cliente}</strong><br><small style="color:var(--text-muted)">Profissional: ${profissionalNome}</small></td>
                    <td>${item.telefone_cliente}</td>
                    <td>${servicoNome}</td>
                    <td>${dataFormatada}</td>
                    <td><span style="background: rgba(99, 102, 241, 0.1); color: var(--accent); padding: 0.25rem 0.5rem; border-radius: 4px; font-weight: bold;">${item.horario}h</span></td>
                    <td>
                        <button class="btn-delete" data-id="${item.id}">
                            <i class="fa-solid fa-trash"></i> Cancelar
                        </button>
                    </td>
                `;
                // Anexa a nova linha estruturada ao corpo da tabela na página
                tabela.appendChild(linha);
            });

            // GATILHO IMPORTANTE: Vincula escutadores de clique nos novos botões que acabaram de nascer na tela
            adicionarEventosDeExclusao();

        } catch (erro) {
            console.error("Erro ao buscar dados:", erro);
            // Retorno visual amigável ao usuário caso a API FastAPI do Python esteja desligada
            tabela.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: #ef4444; padding: 2rem;">
                        ❌ Erro ao conectar com o servidor Python. Certifique-se de que ele está rodando!
                    </td>
                </tr>`;
        }
    };

    // 2. EXCLUSÃO HTTP (DELETE): VÍNCULO DE EVENTOS PARA REMOÇÃO DE REGISTROS
    const adicionarEventosDeExclusao = () => {
        // Seleciona e itera sobre todos os botões de lixeira criados na tela
        document.querySelectorAll('.btn-delete').forEach(botao => {
            botao.addEventListener('click', async (e) => {
                
                // Sobe na árvore de elementos até encontrar o botão e extrai o ID armazenado no 'data-id'
                const id = e.target.closest('.btn-delete').dataset.id;
                
                // Janela de confirmação nativa (Modo de segurança)
                if (confirm("Tem certeza que deseja cancelar este agendamento?")) {
                    try {
                        // Envia uma requisição HTTP do tipo DELETE injetando o ID diretamente na URL da API
                        const resposta = await fetch(`${API_URL}/${id}`, {
                            method: 'DELETE'
                        });

                        const resultado = await resposta.json();

                        // Verificação de sucesso do servidor
                        if (resposta.ok) {
                            alert(`✅ ${resultado.mensagem}`);
                            // Recarrega a função assíncrona para atualizar a tabela em tempo real sem dar F5 na página
                            carregarAgendamentos();
                        } else {
                            // Trata potenciais erros devolvidos pela exceção do FastAPI (HTTPException)
                            alert(`⚠️ Erro: ${resultado.detail}`);
                        }

                    } catch (erro) {
                        console.error("Erro ao deletar:", erro);
                        alert("❌ Erro ao conectar com o servidor para cancelar o agendamento.");
                    }
                }
            });
        });
    };

    // DISPARO AUTOMÁTICO: Popula a tabela assim que a página termina de renderizar
    carregarAgendamentos();
});