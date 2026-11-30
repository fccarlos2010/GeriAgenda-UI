
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // CONFIGURAÇÕES E FUNÇÕES AUXILIARES
    // ==========================================

    const API = "http://localhost:3000/api";

    const $ = (id) => document.getElementById(id);

    const obterUsuario = () => {
        return JSON.parse(localStorage.getItem("geriUser") || "null");
    };

    const mostrarMensagem = (elemento, mensagem, tipo = "error") => {
        if (!elemento) return;
        elemento.className = tipo;
        elemento.textContent = mensagem;
    };

    async function requisicaoAPI(endereco, opcoes = {}) {
        const resposta = await fetch(`${API}${endereco}`, {
            ...opcoes,
            headers: {
                "Content-Type": "application/json",
                ...(opcoes.headers || {})
            }
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.erro || dados.mensagem || "Ocorreu um erro.");
        }

        return dados;
    }


    // ==========================================
    // IDENTIFICAÇÃO DO PACIENTE
    // ==========================================

    const usuario = obterUsuario();

    if ($("userName")) {
        $("userName").textContent = usuario?.nome || "Paciente";
    }

    if ($("confPaciente")) {
        $("confPaciente").textContent = usuario?.nome || "Paciente";
    }


    // ==========================================
    // LOGIN - INTEGRADO À API
    // ==========================================

    if ($("loginForm")) {

        $("loginForm").addEventListener("submit", async (e) => {

            e.preventDefault();

            const email = $("email").value.trim();
            const senha = $("senha").value;
            const mensagem = $("loginMsg");

            mostrarMensagem(mensagem, "Verificando acesso...", "success");

            try {

                const dados = await requisicaoAPI("/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ email, senha })
                });

                localStorage.setItem(
                    "geriUser",
                    JSON.stringify(dados.paciente)
                );

                location.href = "datas-horarios.html";

            } catch (erro) {

                mostrarMensagem(mensagem, erro.message);

            }

        });

    }


    // ==========================================
    // CADASTRO - INTEGRADO À API
    // ==========================================

    if ($("cadastroForm")) {

        $("cadastroForm").addEventListener("submit", async (e) => {

            e.preventDefault();

            const nome = $("cadNome").value.trim();
            const email = $("cadEmail").value.trim();
            const senha = $("cadSenha").value;
            const senha2 = $("cadSenha2").value;

            const cpf = $("cadCpf")?.value.trim();
            const telefone = $("cadTel")?.value.trim();

            const mensagem = $("cadMsg");

            if (senha !== senha2) {
                mostrarMensagem(mensagem, "As senhas não conferem.");
                return;
            }

            if (!cpf || !telefone) {
                mostrarMensagem(
                    mensagem,
                    "Preencha também os campos CPF e telefone."
                );
                return;
            }

            mostrarMensagem(mensagem, "Realizando cadastro...", "success");

            try {

                const dados = await requisicaoAPI("/pacientes", {
                    method: "POST",
                    body: JSON.stringify({
                        nome,
                        cpf,
                        telefone,
                        email,
                        senha
                    })
                });

                localStorage.setItem(
                    "geriUser",
                    JSON.stringify(dados.paciente)
                );

                mostrarMensagem(
                    mensagem,
                    "Cadastro realizado com sucesso!",
                    "success"
                );

                setTimeout(() => {
                    location.href = "datas-horarios.html";
                }, 1000);

            } catch (erro) {

                mostrarMensagem(mensagem, erro.message);

            }

        });

    }


    // ==========================================
    // SELEÇÃO DE HORÁRIOS
    // ==========================================

    document.querySelectorAll(".time.available").forEach((botao) => {

        botao.addEventListener("click", () => {

            localStorage.setItem("geriData", "15/09/2026");
            localStorage.setItem("geriHorario", botao.dataset.time);

            location.href = "confirmacao.html";

        });

    });


    // ==========================================
    // SELEÇÃO DE DATAS
    // ==========================================

    document.querySelectorAll(".date-option").forEach((botao) => {

        botao.addEventListener("click", () => {

            localStorage.setItem("geriData", botao.dataset.date);
            localStorage.setItem("geriHorario", "07:30");

            location.href = "confirmacao.html";

        });

    });


    // ==========================================
    // EXIBIÇÃO DA DATA E HORÁRIO DA CONSULTA
    // ==========================================

    if ($("dataConfirmada")) {

        $("dataConfirmada").textContent =
            localStorage.getItem("geriData") || "15/09/2026";

        $("horarioConfirmado").textContent =
            localStorage.getItem("geriHorario") || "07:30";

    }


    // ==========================================
    // CONFIRMAÇÃO DO AGENDAMENTO - API
    // ==========================================

    if ($("confirmar")) {

        $("confirmar").addEventListener("click", async () => {

            const paciente = obterUsuario();
            const data = localStorage.getItem("geriData");
            const horario = localStorage.getItem("geriHorario");

            if (!paciente || !paciente.nome) {
                alert("Faça login antes de confirmar o agendamento.");
                return;
            }

            if (!data || !horario) {
                alert("Selecione uma data e um horário antes de confirmar.");
                return;
            }

            const botao = $("confirmar");

            botao.disabled = true;
            botao.textContent = "Confirmando...";

            try {

                const dados = await requisicaoAPI("/agendamentos", {
                    method: "POST",
                    body: JSON.stringify({
                        paciente: paciente.nome,
                        data,
                        horario
                    })
                });

                localStorage.setItem(
                    "geriAgendamento",
                    JSON.stringify(dados.agendamento)
                );

                location.href = "sucesso.html";

            } catch (erro) {

                alert(erro.message);

                botao.disabled = false;
                botao.textContent = "Confirmar agendamento";

            }

        });

    }


    // ==========================================
    // EXIBIÇÃO DO PROTOCOLO DE CONFIRMAÇÃO
    // ==========================================

    const agendamento = JSON.parse(
        localStorage.getItem("geriAgendamento") || "null"
    );

    if ($("protocolo") && agendamento) {

        $("protocolo").textContent = agendamento.protocolo;
        $("sPaciente").textContent = agendamento.paciente;
        $("sData").textContent = agendamento.data;
        $("sHorario").textContent = agendamento.horario;

    }


    
    // ==========================================
    // MEUS AGENDAMENTOS - CONSULTA À API
    // ==========================================

    if ($("agendaLista")) {

        const lista = $("agendaLista");

        lista.innerHTML = '<div class="notice">Carregando agendamentos...</div>';

        async function carregarAgendamentos() {

            try {

                const paciente = obterUsuario();

                if (!paciente) {
                    lista.innerHTML =
                        '<div class="empty">Faça login para consultar seus agendamentos.</div>';
                    return;
                }

                const dados = await requisicaoAPI("/agendamentos");

                // Aceita a lista retornada diretamente pela API
                // ou dentro de dados.agendamentos.
                const agendamentos = Array.isArray(dados)
                    ? dados
                    : (dados.agendamentos || []);

                const meusAgendamentos = agendamentos.filter((item) => {
                    return item.paciente === paciente.nome;
                });

                if (meusAgendamentos.length === 0) {

                    lista.innerHTML =
                        '<div class="empty">Você ainda não possui agendamentos.</div>';

                    return;
                }

                lista.innerHTML = meusAgendamentos.map((item) => `
                    <div class="agenda-item">
                        <h2>Consulta geriátrica</h2>
                        <b>${item.data} às ${item.horario}</b>
                        <br>
                        Paciente: ${item.paciente}
                        <br>
                        Protocolo: ${item.protocolo}
                        <br>
                        Status: ${item.status || "Confirmado"}
                    </div>
                `).join("");

            } catch (erro) {

                lista.innerHTML =
                    `<div class="error">${erro.message}</div>`;

            }

        }

        carregarAgendamentos();

    }


    // ==========================================
    // FORMULÁRIO DE GERENCIAMENTO DE DATAS
    // ==========================================

    if ($("dataForm")) {

        $("dataForm").addEventListener("submit", (e) => {

            e.preventDefault();

            mostrarMensagem(
                $("dataMsg"),
                "Data adicionada com sucesso (demonstração).",
                "success"
            );

        });

    }


    // ==========================================
    // FORMULÁRIO DE GERENCIAMENTO DE HORÁRIOS
    // ==========================================

    if ($("horaForm")) {

        $("horaForm").addEventListener("submit", (e) => {

            e.preventDefault();

            mostrarMensagem(
                $("horaMsg"),
                "Horário adicionado com sucesso (demonstração).",
                "success"
            );

        });

    }

});
