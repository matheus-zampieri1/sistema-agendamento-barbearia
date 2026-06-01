document.addEventListener('DOMContentLoaded', () => {
    // CAPTURA DE ELEMENTOS BASE DO FORMULÁRIO
    const form = document.querySelector('.booking-form');
    const dateInput = document.getElementById('date');
    const timeSlots = document.querySelectorAll('.time-slot input');
    
    // SELETORES DAS ABAS LATERAIS (SIDEBAR)
    const btnNovoAgendamento = document.getElementById('btn-novo-agendamento');
    const btnMeusHorarios = document.getElementById('btn-meus-horarios');
    
    // SELETORES DOS RECIPIENTES DE CONTEÚDO (Containers do HTML)
    const containerNovoAgendamento = document.getElementById('container-novo-agendamento');
    const secaoMeusHorarios = document.getElementById('secao-meus-horarios');
    const listaHorariosCliente = document.getElementById('lista-horarios-cliente');

    // ENDPOINT DA API: Caminho do servidor backend em Python
    const API_URL = "http://127.0.0.1:8000/api/agendamentos";

    // 1. CONFIGURAÇÃO DE SEGURANÇA: DATA MÍNIMA (BLOQUEIA DATAS PASSADAS)
    const configurarDataMinima = () => {
        const hoje = new Date();
        const ano = hoje.getFullYear();
        const mes = String(hoje.getMonth() + 1).padStart(2, '0');
        const dia = String(hoje.getDate()).padStart(2, '0');
        
        // Aplica o formato AAAA-MM-DD no atributo 'min' do input de data
        dateInput.min = `${ano}-${mes}-${dia}`;
    };

    // 2. SISTEMA DE NAVEGAÇÃO DA BARRA LATERAL (ALTERNÂNCIA DE TELAS)
    
    // Ação ao clicar no botão "Novo Agendamento"
    btnNovoAgendamento.addEventListener('click', (e) => {
        e.preventDefault();
        // Altera as classes do CSS para realçar a aba ativa
        btnNovoAgendamento.classList.add('active');
        btnMeusHorarios.classList.remove('active');
        
        // Exibe o formulário de marcação e oculta os horários salvos
        containerNovoAgendamento.style.display = 'block';
        secaoMeusHorarios.style.display = 'none';
    });

    // Ação ao clicar no botão "Meus Horários"
    btnMeusHorarios.addEventListener('click', async (e) => {
        e.preventDefault();
        // Altera as classes do CSS para realçar a aba ativa
        btnMeusHorarios.classList.add('active');
        btnNovoAgendamento.classList.remove('active');
        
        // Oculta o formulário de marcação e exibe a listagem de horários salvos
        containerNovoAgendamento.style.display = 'none';
        secaoMeusHorarios.style.display = 'block';

        // Dispara a busca assíncrona no banco de dados
        await carregarHorariosDoCliente();
    });

    // 3. CONSULTA HTTP (GET): REQUISIÇÃO DOS HORÁRIOS SALVOS NO BACKEND
    const carregarHorariosDoCliente = async () => {
        try {
            // Define uma mensagem visual provisória de carregamento na tabela
            listaHorariosCliente.innerHTML = '<tr><td colspan="4" style="text-align:center;">Carregando seus horários...</td></tr>';
            
            // Faz a chamada assíncrona para o endpoint Python
            const resposta = await fetch(API_URL);
            const agendamentos = await resposta.json();

            // Validação: Caso o banco de dados esteja vazio
            if (agendamentos.length === 0) {
                listaHorariosCliente.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-muted);">Você ainda não tem nenhum horário marcado.</td></tr>';
                return;
            }

            // Limpa o aviso provisório para começar a construir as linhas reais
            listaHorariosCliente.innerHTML = '';

            // Dicionários locais para traduzir as chaves do banco em nomes amigáveis na tela
            const nomesServicos = { corte: 'Corte de Cabelo', barba: 'Barba Completa', combo: 'Combo Cabelo + Barba' };
            const nomesProfissionais = { marcos: 'Marcos Oliveira', lucas: 'Lucas Souza' };

            // Laço de repetição para renderizar cada agendamento retornado pelo Python
            agendamentos.forEach(item => {
                // Converte a data do padrão americano (AAAA-MM-DD) para o brasileiro (DD/MM/AAAA)
                const dataBR = item.data.split('-').reverse().join('/');
                
                // Cria e insere o elemento HTML da linha (tr) na tabela
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${nomesServicos[item.servico] || item.servico}</strong></td>
                    <td>${nomesProfissionais[item.profissional] || item.profissional}</td>
                    <td>${dataBR}</td>
                    <td><span style="background: rgba(99, 102, 241, 0.1); color: var(--accent); padding: 0.25rem 0.5rem; border-radius: 4px; font-weight: bold;">${item.horario}h</span></td>
                `;
                listaHorariosCliente.appendChild(tr);
            });
        } catch (erro) {
            console.error(erro);
            listaHorariosCliente.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red;">Erro ao carregar os dados do servidor.</td></tr>';
        }
    };

    // 4. CADASTRO HTTP (POST): ENVIO DO FORMULÁRIO DE AGENDAMENTO
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); // Evita que a página recarregue e limpe os dados antes da hora

        // Captura e extração manual de todos os inputs do formulário
        const formData = new FormData(form);
        const servico = formData.get('servico');
        const profesional = formData.get('profissional');
        const nome_cliente = formData.get('nome_cliente');
        const telefone_cliente = formData.get('telefone_cliente');
        const data = formData.get('data_agendamento');
        const horario = formData.get('horario');

        // Validação preventiva de campos em branco
        if (!nome_cliente.trim() || !telefone_cliente.trim() || !data || !horario) {
            return alert('Por favor, preencha todos os campos e escolha um horário.');
        }

        // Montagem do objeto JSON no formato exato esperado pelo Pydantic Schema do Python
        const dadosAgendamento = {
            servico: servico,
            profissional: profesional, 
            nome_cliente: nome_cliente,
            telefone_cliente: telefone_cliente,
            data: data,
            horario: horario
        };

        try {
            // Dispara a requisição de inserção para o Backend
            const resposta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dadosAgendamento)
            });

            const resultado = await resposta.json();

            // Tratamento de Resposta da API
            if (resposta.ok) {
                alert(`🎉 ${resultado.mensagem}`);
                form.reset(); // Reseta os dados textuais informados nos inputs
                
                // Reseta os estilos de foco e tamanho aplicados nos botões de horário (time-slots)
                document.querySelectorAll('.time-slot span').forEach(span => {
                    span.style.transform = 'scale(1)';
                    span.style.boxShadow = 'none';
                });

                // Transiciona o usuário automaticamente para ver o novo registro na tabela
                btnMeusHorarios.click();
            } else {
                // Caso o Python recuse (Ex: horário em conflito / já preenchido)
                alert(`⚠️ Erro: ${resultado.detail}`);
            }
        } catch (erro) {
            alert("❌ Erro ao conectar com o servidor.");
        }
    });

    // 5. INTERAÇÃO INTERFACE (UX): ANIMAÇÃO DOS BOTÕES DE HORÁRIO
    timeSlots.forEach(slot => {
        slot.addEventListener('change', (e) => {
            // Remove o realce e a sombra de todos os horários não selecionados
            document.querySelectorAll('.time-slot span').forEach(span => {
                span.style.transform = 'scale(1)';
                span.style.boxShadow = 'none';
            });
            // Aplica um leve zoom (1.05) e sombra neon no horário que o cliente marcou
            if (e.target.checked) {
                const spanSelected = e.target.nextElementSibling;
                spanSelected.style.transform = 'scale(1.05)';
                spanSelected.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.2)';
            }
        });
    });

    // INICIALIZADORES AUTOMÁTICOS
    configurarDataMinima();
});